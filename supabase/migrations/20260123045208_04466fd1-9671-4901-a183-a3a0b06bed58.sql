-- Add AI kill switch to platform_config
INSERT INTO platform_config (key, value, category, description)
VALUES ('ai_functions_enabled', 'false', 'ai', 'Global kill switch for AI edge functions - set to false to disable all AI token consumption')
ON CONFLICT (key) DO UPDATE SET value = 'false', updated_at = now();