-- Fix RLS policies that use WITH CHECK (true)
-- Replace with proper authentication checks

-- Drop and recreate godmode_audit insert policy
DROP POLICY IF EXISTS "System can insert godmode audit" ON public.godmode_audit;
CREATE POLICY "Authenticated users can insert godmode audit" ON public.godmode_audit
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Drop and recreate ethics scores insert policy  
DROP POLICY IF EXISTS "System can insert ethics scores" ON public.grok_ethics_scores;
CREATE POLICY "Authenticated users can insert ethics scores" ON public.grok_ethics_scores
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

-- Drop and recreate claims insert policy
DROP POLICY IF EXISTS "System can insert claims" ON public.grok_claims;
CREATE POLICY "Authenticated users can insert claims" ON public.grok_claims
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND
    session_id IN (SELECT id FROM public.chat_sessions WHERE user_id = auth.uid())
  );