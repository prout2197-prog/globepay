-- ============================ money requests ============================
CREATE TYPE public.money_request_status AS ENUM ('pending','approved','declined','cancelled');

CREATE TABLE public.money_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL,
  payer_id uuid NOT NULL,
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  currency text NOT NULL DEFAULT 'USD',
  note text,
  status public.money_request_status NOT NULL DEFAULT 'pending',
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX money_requests_requester_idx ON public.money_requests (requester_id, created_at DESC);
CREATE INDEX money_requests_payer_idx ON public.money_requests (payer_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE ON public.money_requests TO authenticated;
GRANT ALL ON public.money_requests TO service_role;
ALTER TABLE public.money_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own requests read" ON public.money_requests FOR SELECT TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = payer_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "own requests insert" ON public.money_requests FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = requester_id AND status = 'pending' AND requester_id <> payer_id);
CREATE POLICY "own requests update" ON public.money_requests FOR UPDATE TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = payer_id OR public.has_role(auth.uid(),'admin'))
  WITH CHECK (auth.uid() = requester_id OR auth.uid() = payer_id OR public.has_role(auth.uid(),'admin'));

CREATE TRIGGER money_requests_updated_at BEFORE UPDATE ON public.money_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.respond_money_request(_request_id uuid, _decision public.money_request_status)
RETURNS public.money_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _r public.money_requests; _uid uuid := auth.uid(); _bal bigint; _locked bigint;
        _payer_acc text; _req_acc text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authorised'; END IF;
  IF _decision NOT IN ('approved','declined','cancelled') THEN RAISE EXCEPTION 'Invalid decision'; END IF;

  SELECT * INTO _r FROM public.money_requests WHERE id = _request_id FOR UPDATE;
  IF _r.id IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF _r.status <> 'pending' THEN RAISE EXCEPTION 'This request has already been handled'; END IF;

  IF _decision = 'cancelled' THEN
    IF _uid <> _r.requester_id THEN RAISE EXCEPTION 'Only the requester can cancel'; END IF;
  ELSE
    IF _uid <> _r.payer_id THEN RAISE EXCEPTION 'Only the payer can respond'; END IF;
  END IF;

  IF _decision = 'approved' THEN
    SELECT balance_cents, locked_cents INTO _bal, _locked FROM public.wallets WHERE user_id = _r.payer_id FOR UPDATE;
    IF _bal IS NULL THEN RAISE EXCEPTION 'Wallet not found'; END IF;
    IF (_bal - COALESCE(_locked,0)) < _r.amount_cents THEN RAISE EXCEPTION 'Insufficient available balance'; END IF;

    UPDATE public.wallets SET balance_cents = balance_cents - _r.amount_cents WHERE user_id = _r.payer_id;
    INSERT INTO public.wallets (user_id) VALUES (_r.requester_id) ON CONFLICT (user_id) DO NOTHING;
    UPDATE public.wallets SET balance_cents = balance_cents + _r.amount_cents WHERE user_id = _r.requester_id;

    SELECT account_no INTO _payer_acc FROM public.profiles WHERE id = _r.payer_id;
    SELECT account_no INTO _req_acc FROM public.profiles WHERE id = _r.requester_id;

    INSERT INTO public.transactions (user_id, type, status, amount_cents, net_cents, method_name, counterparty_account, note)
    VALUES (_r.payer_id, 'transfer_out', 'completed', _r.amount_cents, _r.amount_cents, 'Money request', _req_acc, _r.note),
           (_r.requester_id, 'transfer_in', 'completed', _r.amount_cents, _r.amount_cents, 'Money request', _payer_acc, _r.note);
  END IF;

  UPDATE public.money_requests SET status = _decision, decided_at = now()
    WHERE id = _request_id RETURNING * INTO _r;
  RETURN _r;
END; $$;

-- ============================== lucky wheel ==============================
CREATE TABLE public.wheel_segments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  prize_cents bigint NOT NULL DEFAULT 0 CHECK (prize_cents >= 0),
  weight integer NOT NULL DEFAULT 1 CHECK (weight >= 0),
  color text NOT NULL DEFAULT '#0f766e',
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wheel_segments TO authenticated;
GRANT SELECT ON public.wheel_segments TO anon;
GRANT ALL ON public.wheel_segments TO service_role;
ALTER TABLE public.wheel_segments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "active segments readable" ON public.wheel_segments FOR SELECT TO anon, authenticated
  USING (is_active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin segments manage" ON public.wheel_segments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER wheel_segments_updated_at BEFORE UPDATE ON public.wheel_segments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.wheel_spins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  segment_id uuid REFERENCES public.wheel_segments(id) ON DELETE SET NULL,
  label text NOT NULL,
  prize_cents bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wheel_spins_user_idx ON public.wheel_spins (user_id, created_at DESC);
GRANT SELECT ON public.wheel_spins TO authenticated;
GRANT ALL ON public.wheel_spins TO service_role;
ALTER TABLE public.wheel_spins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own spins read" ON public.wheel_spins FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.spin_wheel()
RETURNS public.wheel_spins
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _total bigint; _pick bigint; _acc bigint := 0;
        _seg public.wheel_segments; _spin public.wheel_spins; _last timestamptz;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authorised'; END IF;

  SELECT max(created_at) INTO _last FROM public.wheel_spins WHERE user_id = _uid;
  IF _last IS NOT NULL AND _last > now() - interval '24 hours' THEN
    RAISE EXCEPTION 'You have already used your free spin. Come back in 24 hours.';
  END IF;

  SELECT COALESCE(sum(weight),0) INTO _total FROM public.wheel_segments WHERE is_active AND weight > 0;
  IF _total = 0 THEN RAISE EXCEPTION 'The wheel is not available right now.'; END IF;

  _pick := floor(random() * _total) + 1;
  FOR _seg IN SELECT * FROM public.wheel_segments WHERE is_active AND weight > 0 ORDER BY sort_order, id LOOP
    _acc := _acc + _seg.weight;
    EXIT WHEN _acc >= _pick;
  END LOOP;

  INSERT INTO public.wheel_spins (user_id, segment_id, label, prize_cents)
  VALUES (_uid, _seg.id, _seg.label, _seg.prize_cents) RETURNING * INTO _spin;

  IF _seg.prize_cents > 0 THEN
    INSERT INTO public.wallets (user_id) VALUES (_uid) ON CONFLICT (user_id) DO NOTHING;
    UPDATE public.wallets SET balance_cents = balance_cents + _seg.prize_cents WHERE user_id = _uid;
    INSERT INTO public.transactions (user_id, type, status, amount_cents, net_cents, method_name, note)
    VALUES (_uid, 'bonus', 'completed', _seg.prize_cents, _seg.prize_cents, 'Lucky wheel', _seg.label);
  END IF;

  RETURN _spin;
END; $$;

INSERT INTO public.wheel_segments (label, prize_cents, weight, color, sort_order) VALUES
  ('$1',      100,   28, '#0f766e', 1),
  ('Try again', 0,   30, '#1f2937', 2),
  ('$5',      500,   18, '#b45309', 3),
  ('$10',    1000,   12, '#0e7490', 4),
  ('Try again', 0,   20, '#1f2937', 5),
  ('$25',    2500,    7, '#7c2d12', 6),
  ('$50',    5000,    3, '#4c1d95', 7),
  ('$250',  25000,    1, '#a16207', 8);