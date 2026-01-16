-- Rename all ora_ tables to aura_ tables
ALTER TABLE IF EXISTS ora_creative_patterns RENAME TO aura_creative_patterns;
ALTER TABLE IF EXISTS ora_creative_trends RENAME TO aura_creative_trends;
ALTER TABLE IF EXISTS ora_evolution_log RENAME TO aura_evolution_log;
ALTER TABLE IF EXISTS ora_learning_signals RENAME TO aura_learning_signals;
ALTER TABLE IF EXISTS ora_memory RENAME TO aura_memory;