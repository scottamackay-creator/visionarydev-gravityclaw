import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export interface AuditLogEntry {
  action: string;
  actor_id?: string;
  actor_ip?: string;
  actor_role?: string;
  resource_type?: string;
  resource_id?: string;
  changes?: Record<string, any>;
  metadata?: Record<string, any>;
}

export async function logAudit(entry: AuditLogEntry): Promise<string | null> {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  const { data, error } = await supabase.rpc('log_audit', {
    p_action: entry.action,
    p_actor_id: entry.actor_id || null,
    p_actor_ip: entry.actor_ip || null,
    p_actor_role: entry.actor_role || null,
    p_resource_type: entry.resource_type || null,
    p_resource_id: entry.resource_id || null,
    p_changes: entry.changes || null,
    p_metadata: entry.metadata || null
  });

  if (error) {
    console.error('Audit log error:', error);
    return null;
  }

  return data;
}

export async function logSecurityEvent(
  eventType: string,
  severity: 'info' | 'warning' | 'critical',
  message: string,
  details?: Record<string, any>
): Promise<void> {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  await supabase.rpc('create_system_alert', {
    p_alert_type: eventType,
    p_severity: severity,
    p_message: message,
    p_details: details || null
  });
}
