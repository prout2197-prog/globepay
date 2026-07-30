CREATE TYPE public.card_status AS ENUM ('pending','active','frozen','cancelled');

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
GRANT SELECT ON public.card_products TO authenticated;
GRANT ALL ON public.card_products TO service_role;
ALTER TABLE public.card_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active card products" ON public.card_products FOR SELECT TO anon, authenticated USING (is_active);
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
CREATE POLICY "Users view their own cards" ON public.user_cards FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users create their own cards" ON public.user_cards FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update their own cards" ON public.user_cards FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins manage all cards" ON public.user_cards FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TRIGGER user_cards_updated_at BEFORE UPDATE ON public.user_cards FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.card_products (code, name, tier, scheme, price_cents, monthly_fee_cents, daily_limit_cents, monthly_limit_cents, features, sort_order) VALUES
('basic','Basic Premium Card','basic','VISA', 2500, 0, 200000, 2000000, '["Instant virtual issuance","Global online acceptance","Real-time spend alerts"]', 1),
('gold','Gold Card','gold','VISA', 9900, 500, 1000000, 15000000, '["Higher daily limits","Airport lounge credits","Priority support"]', 2),
('platinum','Platinum Card','platinum','VISA', 24900, 1500, 2500000, 40000000, '["Concierge desk","Travel insurance","1.0% cashback"]', 3),
('world','World Card','world','MASTERCARD', 49900, 2500, 5000000, 90000000, '["Multi-currency wallets","FX at interbank rate","1.5% cashback"]', 4),
('elite','World Elite Card','elite','MASTERCARD', 99900, 4900, 10000000, 250000000, '["Dedicated relationship manager","Unlimited lounge access","2.0% cashback"]', 5),
('business','Business Card','business','VISA', 39900, 2900, 7500000, 150000000, '["Team cards and budgets","Expense exports","Corporate controls"]', 6);