
-- Add new persona types for the 8 new agents
ALTER TYPE synthetic_agent_persona ADD VALUE IF NOT EXISTS 'hermes';
ALTER TYPE synthetic_agent_persona ADD VALUE IF NOT EXISTS 'sage';
ALTER TYPE synthetic_agent_persona ADD VALUE IF NOT EXISTS 'atlas';
ALTER TYPE synthetic_agent_persona ADD VALUE IF NOT EXISTS 'phoenix';
ALTER TYPE synthetic_agent_persona ADD VALUE IF NOT EXISTS 'echo';
ALTER TYPE synthetic_agent_persona ADD VALUE IF NOT EXISTS 'tempo';
ALTER TYPE synthetic_agent_persona ADD VALUE IF NOT EXISTS 'lumen';
ALTER TYPE synthetic_agent_persona ADD VALUE IF NOT EXISTS 'catalyst';
