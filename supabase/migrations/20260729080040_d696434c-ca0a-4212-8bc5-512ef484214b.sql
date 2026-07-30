CREATE TABLE public.card_secrets (
  card_id uuid PRIMARY KEY REFERENCES public.user_cards(id) ON DELETE CASCADE,
  card_number text NOT NULL,
  cvv text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.card_secrets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.card_secrets FROM anon, authenticated;
GRANT ALL ON public.card_secrets TO service_role;

INSERT INTO public.card_secrets (card_id, card_number, cvv)
SELECT id, card_number, cvv FROM public.user_cards
ON CONFLICT (card_id) DO NOTHING;

ALTER TABLE public.user_cards DROP COLUMN card_number;
ALTER TABLE public.user_cards DROP COLUMN cvv;