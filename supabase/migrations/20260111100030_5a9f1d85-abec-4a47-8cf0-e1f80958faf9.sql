-- Drop the tutorial_progress table
DROP TABLE IF EXISTS public.tutorial_progress;

-- Migrate existing 'tutorial' skill_level users to 'beginner'
UPDATE public.profiles 
SET skill_level = 'beginner' 
WHERE skill_level = 'tutorial' OR skill_level IS NULL;