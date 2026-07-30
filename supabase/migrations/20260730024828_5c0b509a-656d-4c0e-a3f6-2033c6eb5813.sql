CREATE TYPE public.tx_type AS ENUM ('deposit','withdrawal','transfer_in','transfer_out','mining_payout','bonus','fee','adjustment','card_fee');
CREATE TYPE public.tx_status AS ENUM ('pending','approved','rejected','completed','cancelled');
CREATE TYPE public.gateway_kind AS ENUM ('deposit','withdrawal');
CREATE TYPE public.gateway_type AS ENUM ('bank','crypto','ewallet','other');
CREATE TYPE public.subscription_status AS ENUM ('pending','active','completed','cancelled');
CREATE TYPE public.card_status AS ENUM ('pending','active','frozen','cancelled');

CREATE TABLE public.wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  balance_cents bigint NOT NULL DEFAULT 0,
  locked_cents bigint NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.wallets TO authenticated;
GRANT ALL ON public.wallets TO service_role;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own wallet read" ON public.wallets FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "own wallet insert" ON public.wallets FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admin wallet update" ON public.wallets FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER wallets_updated_at BEFORE UPDATE ON public.wallets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.payment_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind public.gateway_kind NOT NULL,
  type public.gateway_type NOT NULL DEFAULT 'bank',
  code text NOT NULL,
  name text NOT NULL,
  description text,
  instructions text,
  wallet_address text,
  qr_image_url text,
  fields jsonb NOT NULL DEFAULT '[]'::jsonb,
  min_cents bigint NOT NULL DEFAULT 1000,
  max_cents bigint NOT NULL DEFAULT 100000000,
  fee_percent numeric(6,3) NOT NULL DEFAULT 0,
  fee_flat_cents bigint NOT NULL DEFAULT 0,
  processing_time text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kind, code)
);
GRANT SELECT ON public.payment_methods TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_methods TO authenticated;
GRANT ALL ON public.payment_methods TO service_role;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
CREATE POLICY "active methods readable" ON public.payment_methods FOR SELECT TO anon, authenticated
  USING (is_active OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin methods manage" ON public.payment_methods FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER payment_methods_updated_at BEFORE UPDATE ON public.payment_methods
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type public.tx_type NOT NULL,
  status public.tx_status NOT NULL DEFAULT 'pending',
  amount_cents bigint NOT NULL,
  fee_cents bigint NOT NULL DEFAULT 0,
  net_cents bigint NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  method_id uuid REFERENCES public.payment_methods(id) ON DELETE SET NULL,
  method_name text,
  reference text NOT NULL DEFAULT ('TX' || to_char(now(),'YYMMDD') || lpad((floor(random()*1000000))::bigint::text, 6, '0')),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  note text,
  admin_note text,
  counterparty_account text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX transactions_user_created_idx ON public.transactions (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.transactions TO authenticated;
GRANT ALL ON public.transactions TO service_role;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own tx read" ON public.transactions FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "own tx insert" ON public.transactions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'pending');
CREATE POLICY "admin tx update" ON public.transactions FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER transactions_updated_at BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.card_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  tier text NOT NULL,
  scheme text NOT NULL DEFAULT 'VISA',
  price_cents integer NOT NULL DEFAULT 0,
  monthly_fee_cents integer NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  daily_limit_cents bigint NOT NULL DEFAULT 100000,
  monthly_limit_cents bigint NOT NULL DEFAULT 1000000,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.card_products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.card_products TO authenticated;
GRANT ALL ON public.card_products TO service_role;
ALTER TABLE public.card_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active card products" ON public.card_products FOR SELECT TO anon, authenticated USING (is_active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins manage card products" ON public.card_products FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER card_products_updated_at BEFORE UPDATE ON public.card_products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.user_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.card_products(id) ON DELETE RESTRICT,
  holder_name text NOT NULL,
  card_number text NOT NULL,
  last4 text NOT NULL,
  scheme text NOT NULL DEFAULT 'VISA',
  expiry_month smallint NOT NULL,
  expiry_year smallint NOT NULL,
  cvv text NOT NULL,
  status public.card_status NOT NULL DEFAULT 'pending',
  is_primary boolean NOT NULL DEFAULT false,
  activation_code text,
  activated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX user_cards_one_primary ON public.user_cards (user_id) WHERE is_primary;
GRANT SELECT, INSERT, UPDATE ON public.user_cards TO authenticated;
GRANT ALL ON public.user_cards TO service_role;
ALTER TABLE public.user_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view their own cards" ON public.user_cards FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Users create their own cards" ON public.user_cards FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update their own cards" ON public.user_cards FOR UPDATE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin')) WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));
CREATE TRIGGER user_cards_updated_at BEFORE UPDATE ON public.user_cards FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.mining_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  price_cents bigint NOT NULL,
  daily_return_cents bigint NOT NULL,
  hash_rate text NOT NULL DEFAULT '',
  duration_days integer NOT NULL DEFAULT 30,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.mining_plans TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mining_plans TO authenticated;
GRANT ALL ON public.mining_plans TO service_role;
ALTER TABLE public.mining_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "active plans readable" ON public.mining_plans FOR SELECT TO anon, authenticated
  USING (is_active OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin plans manage" ON public.mining_plans FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER mining_plans_updated_at BEFORE UPDATE ON public.mining_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.mining_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  plan_id uuid NOT NULL REFERENCES public.mining_plans(id) ON DELETE RESTRICT,
  status public.subscription_status NOT NULL DEFAULT 'active',
  invested_cents bigint NOT NULL,
  daily_return_cents bigint NOT NULL,
  earned_cents bigint NOT NULL DEFAULT 0,
  started_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  last_payout_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.mining_subscriptions TO authenticated;
GRANT ALL ON public.mining_subscriptions TO service_role;
ALTER TABLE public.mining_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own subs read" ON public.mining_subscriptions FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "own subs insert" ON public.mining_subscriptions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admin subs update" ON public.mining_subscriptions FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER mining_subscriptions_updated_at BEFORE UPDATE ON public.mining_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, account_type, country_code, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    COALESCE((NEW.raw_user_meta_data->>'account_type')::public.account_type, 'personal'),
    NEW.raw_user_meta_data->>'country_code',
    NEW.raw_user_meta_data->>'phone'
  )
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  INSERT INTO public.wallets (user_id) VALUES (NEW.id) ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END; $function$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

INSERT INTO public.wallets (user_id) SELECT id FROM public.profiles ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.card_products (code, name, tier, scheme, price_cents, monthly_fee_cents, daily_limit_cents, monthly_limit_cents, features, sort_order) VALUES
('basic','Basic Premium Card','basic','VISA', 2500, 0, 200000, 2000000, '["Instant virtual issuance","Global online acceptance","Real-time spend alerts"]'::jsonb, 1),
('gold','Gold Card','gold','VISA', 9900, 500, 1000000, 15000000, '["Higher daily limits","Airport lounge credits","Priority support"]'::jsonb, 2),
('platinum','Platinum Card','platinum','VISA', 24900, 1500, 2500000, 40000000, '["Concierge desk","Travel insurance","1.0% cashback"]'::jsonb, 3),
('world','World Card','world','MASTERCARD', 49900, 2500, 5000000, 90000000, '["Multi-currency wallets","FX at interbank rate","1.5% cashback"]'::jsonb, 4),
('elite','World Elite Card','elite','MASTERCARD', 99900, 4900, 10000000, 250000000, '["Dedicated relationship manager","Unlimited lounge access","2.0% cashback"]'::jsonb, 5),
('business','Business Card','business','VISA', 39900, 2900, 7500000, 150000000, '["Team cards and budgets","Expense exports","Corporate controls"]'::jsonb, 6);

INSERT INTO public.mining_plans (code, name, price_cents, daily_return_cents, hash_rate, duration_days, features, sort_order) VALUES
('silver','Silver Package',500000,15000,'35 TH/s',30,'["Daily payouts","24/7 monitoring","Email reports"]'::jsonb,1),
('gold','Gold Package',2500000,90000,'180 TH/s',30,'["Daily payouts","Priority hash allocation","Dedicated manager"]'::jsonb,2),
('diamond','Diamond Package',5000000,210000,'400 TH/s',30,'["Daily payouts","Highest hash tier","Dedicated manager","Quarterly review"]'::jsonb,3);

INSERT INTO public.payment_methods (kind, type, code, name, description, instructions, wallet_address, fields, min_cents, max_cents, fee_percent, fee_flat_cents, processing_time, sort_order) VALUES
('deposit','bank','bank-transfer','Bank Transfer','Wire or local transfer to our settlement account.','Transfer the exact amount to the account below, then upload your reference number.',NULL,
 '[{"key":"sender_name","label":"Sender Name","type":"text","required":true},{"key":"bank_name","label":"Your Bank","type":"text","required":true},{"key":"reference","label":"Transfer Reference","type":"text","required":true},{"key":"paid_at","label":"Date Paid","type":"date","required":false}]'::jsonb,
 5000,50000000,0,0,'1-2 business days',1),
('deposit','crypto','btc','Bitcoin (BTC)','Send BTC to the address below.','Send the exact BTC equivalent, then paste your transaction hash.','bc1qgnp0x9lq3wq7v2j8s4kd6z0m5r7tqxu2c8v3ne',
 '[{"key":"tx_hash","label":"Transaction Hash","type":"text","required":true},{"key":"from_wallet","label":"Sending Wallet","type":"text","required":false}]'::jsonb,
 2000,100000000,0,0,'10-60 minutes',2),
('deposit','crypto','usdt-trc20','USDT (TRC20)','Send USDT on the Tron network.','Only send USDT via TRC20. Other networks will be lost.','TXk9Pq2vY7mLd4nRs6Wc1Ub8Ha3Zf5Ge2Q',
 '[{"key":"tx_hash","label":"Transaction Hash","type":"text","required":true}]'::jsonb,
 2000,100000000,0,0,'5-30 minutes',3),
('withdrawal','bank','bank-transfer','Bank Transfer','Payout to your bank account.','Payouts are reviewed by compliance before release.',NULL,
 '[{"key":"bank_name","label":"Bank Name","type":"text","required":true},{"key":"account_name","label":"Account Name","type":"text","required":true},{"key":"account_no","label":"Account Number","type":"text","required":true},{"key":"country","label":"Country","type":"text","required":true},{"key":"swift","label":"SWIFT / IBAN","type":"text","required":true},{"key":"bank_address","label":"Bank Address","type":"textarea","required":false}]'::jsonb,
 5000,20000000,1.5,0,'1-3 business days',1),
('withdrawal','crypto','btc','Bitcoin Wallet','Payout in BTC.','Double-check your address. Crypto payouts are irreversible.',NULL,
 '[{"key":"wallet_address","label":"BTC Wallet Address","type":"text","required":true},{"key":"network","label":"Network","type":"select","required":true,"options":["Bitcoin","Lightning"]}]'::jsonb,
 5000,20000000,1,0,'Within 24 hours',2),
('withdrawal','ewallet','paypal','PayPal','Payout to a verified PayPal account.','PayPal payouts may attract provider fees.',NULL,
 '[{"key":"paypal_email","label":"PayPal Email","type":"text","required":true}]'::jsonb,
 2000,5000000,2.5,0,'1-2 business days',3);

INSERT INTO public.site_settings (key, value, is_public) VALUES
('fees','{"deposit_percent":0,"withdrawal_percent":1.5,"transfer_percent":0,"min_withdrawal_cents":5000}'::jsonb,true),
('bonus','{"signup_bonus_cents":0,"referral_bonus_cents":0,"enabled":false}'::jsonb,true),
('operations','{"require_kyc_for_withdrawal":true,"require_card_for_operations":true}'::jsonb,true)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;