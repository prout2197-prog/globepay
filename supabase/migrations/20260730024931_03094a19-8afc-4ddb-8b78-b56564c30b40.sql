ALTER TABLE public.user_cards DROP COLUMN card_number, DROP COLUMN cvv;

CREATE TABLE public.card_secrets (
  card_id uuid PRIMARY KEY REFERENCES public.user_cards(id) ON DELETE CASCADE,
  card_number text NOT NULL,
  cvv text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.card_secrets TO service_role;
ALTER TABLE public.card_secrets ENABLE ROW LEVEL SECURITY;
-- no policies: only service_role (which bypasses RLS) may touch this table.

CREATE OR REPLACE FUNCTION public.claim_admin_role()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN RETURN false; END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (_uid, 'admin') ON CONFLICT DO NOTHING;
  RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_set_role(_user_id uuid, _role public.app_role, _grant boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not authorised'; END IF;
  IF _grant THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, _role) ON CONFLICT DO NOTHING;
  ELSE
    IF _role = 'admin' AND (SELECT count(*) FROM public.user_roles WHERE role = 'admin') <= 1 THEN
      RAISE EXCEPTION 'At least one administrator must remain';
    END IF;
    DELETE FROM public.user_roles WHERE user_id = _user_id AND role = _role;
  END IF;
  RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_adjust_wallet(_user_id uuid, _amount_cents bigint, _reason text DEFAULT NULL)
RETURNS public.wallets LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _w public.wallets;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not authorised'; END IF;
  INSERT INTO public.wallets (user_id) VALUES (_user_id) ON CONFLICT (user_id) DO NOTHING;
  UPDATE public.wallets SET balance_cents = balance_cents + _amount_cents
    WHERE user_id = _user_id RETURNING * INTO _w;
  IF _w.balance_cents < 0 THEN RAISE EXCEPTION 'Adjustment would make the balance negative'; END IF;
  INSERT INTO public.transactions (user_id, type, status, amount_cents, net_cents, note, admin_note, reviewed_by, reviewed_at)
  VALUES (_user_id, 'adjustment', 'completed', abs(_amount_cents), _amount_cents,
          CASE WHEN _amount_cents >= 0 THEN 'Manual credit' ELSE 'Manual debit' END, _reason, auth.uid(), now());
  RETURN _w;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_review_transaction(_tx_id uuid, _decision public.tx_status, _admin_note text DEFAULT NULL)
RETURNS public.transactions LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _tx public.transactions;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not authorised'; END IF;
  IF _decision NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'Invalid decision'; END IF;

  SELECT * INTO _tx FROM public.transactions WHERE id = _tx_id FOR UPDATE;
  IF _tx.id IS NULL THEN RAISE EXCEPTION 'Transaction not found'; END IF;
  IF _tx.status <> 'pending' THEN RAISE EXCEPTION 'This request has already been reviewed'; END IF;

  INSERT INTO public.wallets (user_id) VALUES (_tx.user_id) ON CONFLICT (user_id) DO NOTHING;

  IF _decision = 'approved' THEN
    IF _tx.type = 'deposit' THEN
      UPDATE public.wallets SET balance_cents = balance_cents + _tx.net_cents WHERE user_id = _tx.user_id;
    ELSIF _tx.type = 'withdrawal' THEN
      UPDATE public.wallets
        SET locked_cents = greatest(locked_cents - _tx.amount_cents, 0),
            balance_cents = balance_cents - _tx.amount_cents
        WHERE user_id = _tx.user_id;
      IF (SELECT balance_cents FROM public.wallets WHERE user_id = _tx.user_id) < 0 THEN
        RAISE EXCEPTION 'Insufficient balance to release this payout';
      END IF;
    END IF;
  ELSE
    IF _tx.type = 'withdrawal' THEN
      UPDATE public.wallets SET locked_cents = greatest(locked_cents - _tx.amount_cents, 0) WHERE user_id = _tx.user_id;
    END IF;
  END IF;

  UPDATE public.transactions
    SET status = CASE WHEN _decision = 'approved' THEN 'completed'::public.tx_status ELSE 'rejected'::public.tx_status END,
        admin_note = COALESCE(_admin_note, admin_note),
        reviewed_by = auth.uid(), reviewed_at = now()
    WHERE id = _tx_id RETURNING * INTO _tx;
  RETURN _tx;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_review_kyc(_submission_id uuid, _decision public.kyc_status, _notes text DEFAULT NULL)
RETURNS public.kyc_submissions LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _row public.kyc_submissions;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not authorised'; END IF;
  IF _decision NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'Invalid decision'; END IF;

  UPDATE public.kyc_submissions
    SET status = _decision, review_notes = COALESCE(_notes, review_notes),
        reviewed_by = auth.uid(), reviewed_at = now()
    WHERE id = _submission_id RETURNING * INTO _row;
  IF _row.id IS NULL THEN RAISE EXCEPTION 'Submission not found'; END IF;

  UPDATE public.profiles SET kyc_status = _decision WHERE id = _row.user_id;
  RETURN _row;
END; $$;

REVOKE ALL ON FUNCTION public.claim_admin_role() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_set_role(uuid, public.app_role, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_adjust_wallet(uuid, bigint, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_review_transaction(uuid, public.tx_status, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_review_kyc(uuid, public.kyc_status, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_admin_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_adjust_wallet(uuid, bigint, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_transaction(uuid, public.tx_status, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_kyc(uuid, public.kyc_status, text) TO authenticated;