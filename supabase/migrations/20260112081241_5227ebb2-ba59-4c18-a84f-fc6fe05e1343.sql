-- Phase 1: Add branding columns to projects table
ALTER TABLE projects ADD COLUMN IF NOT EXISTS site_name TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS hide_branding BOOLEAN DEFAULT false;

-- Update credit pack prices (+10%)
UPDATE credit_packs SET price_cents = 550 WHERE name = 'Small Pack';
UPDATE credit_packs SET price_cents = 2200 WHERE name = 'Medium Pack';
UPDATE credit_packs SET price_cents = 5500 WHERE name = 'Large Pack';
UPDATE credit_packs SET price_cents = 16500 WHERE name = 'Mega Pack';