-- Add r2_key column to store the R2 storage key for deployed projects
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS r2_key TEXT;

-- Fix existing published projects that don't have a site_name
-- Generate site_name from title for projects that are published but missing site_name
UPDATE public.projects
SET site_name = LOWER(REGEXP_REPLACE(REGEXP_REPLACE(title, '[^a-zA-Z0-9]+', '-', 'g'), '^-|-$', '', 'g'))
WHERE is_published = true 
  AND site_name IS NULL 
  AND title IS NOT NULL;

-- Add index on site_name for faster lookups
CREATE INDEX IF NOT EXISTS idx_projects_site_name ON public.projects(site_name) WHERE site_name IS NOT NULL;

-- Add index for published projects lookup
CREATE INDEX IF NOT EXISTS idx_projects_published ON public.projects(is_published) WHERE is_published = true;