-- Update credit_packs with new 2025 market-aligned pricing
UPDATE public.credit_packs 
SET 
  name = 'Boost Pack',
  credits = 150,
  price_cents = 900,
  stripe_price_id = 'price_1SqounF2ucekv9XJpaOz6sfy'
WHERE name = 'Small Pack';

UPDATE public.credit_packs 
SET 
  name = 'Plus Pack',
  credits = 400,
  price_cents = 1900,
  stripe_price_id = 'price_1SqoupF2ucekv9XJs0mvElKT'
WHERE name = 'Medium Pack';

UPDATE public.credit_packs 
SET 
  name = 'Power Pack',
  credits = 1000,
  price_cents = 3900,
  stripe_price_id = 'price_1SqouqF2ucekv9XJ37sQ4SUl'
WHERE name = 'Large Pack';

UPDATE public.credit_packs 
SET 
  name = 'Unlimited Pack',
  credits = 2500,
  price_cents = 7900,
  stripe_price_id = 'price_1SqousF2ucekv9XJq9OWPzv5'
WHERE name = 'Mega Pack';