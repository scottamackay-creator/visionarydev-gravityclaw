-- Update core identity in grok_memory to use Gabriel instead of Grok
UPDATE public.grok_memory 
SET value = jsonb_set(value, '{name}', '"Gabriel"'),
    updated_at = now()
WHERE key = 'core_identity' 
AND value->>'name' = 'Grok';

-- Update any tutorial steps that reference Grok to use Gabriel
UPDATE public.tutorials 
SET steps = replace(steps::text, 'Grok', 'Gabriel')::jsonb,
    updated_at = now()
WHERE steps::text LIKE '%Grok%';