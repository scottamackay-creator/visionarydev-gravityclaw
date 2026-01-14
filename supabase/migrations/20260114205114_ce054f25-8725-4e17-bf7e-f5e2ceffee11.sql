-- Add policy to allow authenticated users to insert their own error logs
-- This enables client-side error logging while maintaining security
CREATE POLICY "Authenticated users can log errors"
ON public.audit_logs
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND (
    actor_id::text = auth.uid()::text
    OR actor_id IS NULL
  )
  AND action IN ('error', 'client_error', 'ui_error', 'frontend_error')
);