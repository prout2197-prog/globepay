
-- Allow the first user to claim the admin role when none exists
CREATE OR REPLACE FUNCTION public.claim_admin_role()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _exists boolean;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') INTO _exists;
  IF _exists THEN
    RETURN false;
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (_uid, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_admin_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_admin_role() TO authenticated;

-- Admin review of pending deposits/withdrawals with atomic wallet effects
CREATE OR REPLACE FUNCTION public.admin_review_transaction(
  _tx_id uuid,
  _decision text,
  _admin_note text DEFAULT NULL
)
RETURNS public.transactions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _tx public.transactions;
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin') THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  IF _decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid decision';
  END IF;

  SELECT * INTO _tx FROM public.transactions WHERE id = _tx_id FOR UPDATE;
  IF _tx.id IS NULL THEN
    RAISE EXCEPTION 'Transaction not found';
  END IF;
  IF _tx.status <> 'pending' THEN
    RAISE EXCEPTION 'This request has already been reviewed';
  END IF;

  IF _tx.type = 'deposit' THEN
    IF _decision = 'approved' THEN
      UPDATE public.wallets
        SET balance_cents = balance_cents + _tx.net_cents, updated_at = now()
        WHERE user_id = _tx.user_id;
    END IF;
  ELSIF _tx.type = 'withdrawal' THEN
    IF _decision = 'approved' THEN
      UPDATE public.wallets
        SET balance_cents = balance_cents - _tx.amount_cents,
            locked_cents = GREATEST(locked_cents - _tx.amount_cents, 0),
            updated_at = now()
        WHERE user_id = _tx.user_id;
    ELSE
      UPDATE public.wallets
        SET locked_cents = GREATEST(locked_cents - _tx.amount_cents, 0), updated_at = now()
        WHERE user_id = _tx.user_id;
    END IF;
  END IF;

  UPDATE public.transactions
    SET status = CASE WHEN _decision = 'approved' THEN 'completed'::tx_status ELSE 'rejected'::tx_status END,
        admin_note = COALESCE(_admin_note, admin_note),
        reviewed_by = _uid,
        reviewed_at = now(),
        updated_at = now()
    WHERE id = _tx_id
    RETURNING * INTO _tx;

  RETURN _tx;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_review_transaction(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_transaction(uuid, text, text) TO authenticated;

-- Admin adjustment of a user's wallet balance (credits/debits with ledger entry)
CREATE OR REPLACE FUNCTION public.admin_adjust_wallet(
  _user_id uuid,
  _amount_cents bigint,
  _reason text DEFAULT NULL
)
RETURNS public.wallets
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _wallet public.wallets;
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin') THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  IF _amount_cents = 0 THEN
    RAISE EXCEPTION 'Amount must not be zero';
  END IF;

  INSERT INTO public.wallets (user_id) VALUES (_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  UPDATE public.wallets
    SET balance_cents = balance_cents + _amount_cents, updated_at = now()
    WHERE user_id = _user_id
    RETURNING * INTO _wallet;

  IF _wallet.balance_cents < 0 THEN
    RAISE EXCEPTION 'Adjustment would make the balance negative';
  END IF;

  INSERT INTO public.transactions (user_id, type, status, amount_cents, net_cents, method_name, admin_note, reviewed_by, reviewed_at)
  VALUES (
    _user_id,
    CASE WHEN _amount_cents > 0 THEN 'bonus'::tx_type ELSE 'adjustment'::tx_type END,
    'completed'::tx_status,
    abs(_amount_cents),
    _amount_cents,
    'Admin adjustment',
    _reason,
    _uid,
    now()
  );

  RETURN _wallet;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_adjust_wallet(uuid, bigint, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_wallet(uuid, bigint, text) TO authenticated;

-- Admin role management (grant/revoke) guarded inside the function
CREATE OR REPLACE FUNCTION public.admin_set_role(
  _user_id uuid,
  _role app_role,
  _grant boolean
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin') THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  IF _grant THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, _role)
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    IF _role = 'admin' AND _user_id = _uid THEN
      RAISE EXCEPTION 'You cannot remove your own admin role';
    END IF;
    DELETE FROM public.user_roles WHERE user_id = _user_id AND role = _role;
  END IF;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_role(uuid, app_role, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_role(uuid, app_role, boolean) TO authenticated;

-- Admin review of KYC submissions, syncing the profile status
CREATE OR REPLACE FUNCTION public.admin_review_kyc(
  _submission_id uuid,
  _decision text,
  _notes text DEFAULT NULL
)
RETURNS public.kyc_submissions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _row public.kyc_submissions;
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin') THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  IF _decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid decision';
  END IF;

  UPDATE public.kyc_submissions
    SET status = _decision::kyc_status,
        review_notes = COALESCE(_notes, review_notes),
        reviewed_by = _uid,
        reviewed_at = now(),
        updated_at = now()
    WHERE id = _submission_id
    RETURNING * INTO _row;

  IF _row.id IS NULL THEN
    RAISE EXCEPTION 'Submission not found';
  END IF;

  UPDATE public.profiles
    SET kyc_status = _decision::kyc_status, updated_at = now()
    WHERE id = _row.user_id;

  RETURN _row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_review_kyc(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_kyc(uuid, text, text) TO authenticated;
