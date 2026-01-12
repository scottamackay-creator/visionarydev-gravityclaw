-- Add unique constraint and index for site_name subdomain routing
-- First, create a function to validate site_name format
CREATE OR REPLACE FUNCTION validate_site_name(name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  -- Must be 3-50 chars, lowercase alphanumeric and hyphens, no leading/trailing hyphens
  RETURN name ~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$' OR name ~ '^[a-z0-9]{3}$';
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Add validation trigger for site_name
CREATE OR REPLACE FUNCTION check_site_name()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.site_name IS NOT NULL AND NOT validate_site_name(NEW.site_name) THEN
    RAISE EXCEPTION 'Invalid site_name: must be 3-50 lowercase alphanumeric characters or hyphens, cannot start or end with hyphen';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger if not exists
DROP TRIGGER IF EXISTS validate_site_name_trigger ON projects;
CREATE TRIGGER validate_site_name_trigger
  BEFORE INSERT OR UPDATE OF site_name ON projects
  FOR EACH ROW
  EXECUTE FUNCTION check_site_name();

-- Add unique constraint on site_name (allows NULL, but non-null must be unique)
ALTER TABLE projects DROP CONSTRAINT IF EXISTS projects_site_name_unique;
ALTER TABLE projects ADD CONSTRAINT projects_site_name_unique UNIQUE (site_name);

-- Create index for fast subdomain lookups
DROP INDEX IF EXISTS idx_projects_site_name;
CREATE INDEX idx_projects_site_name ON projects(site_name) WHERE site_name IS NOT NULL;