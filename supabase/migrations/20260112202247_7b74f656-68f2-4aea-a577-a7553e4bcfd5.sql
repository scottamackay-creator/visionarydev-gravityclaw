-- Fix search_path for the functions we just created
CREATE OR REPLACE FUNCTION validate_site_name(name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN name ~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$' OR name ~ '^[a-z0-9]{3}$';
END;
$$ LANGUAGE plpgsql IMMUTABLE SET search_path = public;

CREATE OR REPLACE FUNCTION check_site_name()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.site_name IS NOT NULL AND NOT validate_site_name(NEW.site_name) THEN
    RAISE EXCEPTION 'Invalid site_name: must be 3-50 lowercase alphanumeric characters or hyphens, cannot start or end with hyphen';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;