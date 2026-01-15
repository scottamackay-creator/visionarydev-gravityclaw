import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ScheduleRequest {
  action: 'create' | 'update' | 'delete' | 'trigger' | 'get_due' | 'process_due';
  scheduleId?: string;
  projectId?: string;
  config?: {
    schedule_type?: string;
    cron_expression?: string;
    agents?: string[];
    focus_areas?: string[];
    alert_threshold?: number;
    enabled?: boolean;
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    let userId: string | null = null;
    
    if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      const { data: { user } } = await supabase.auth.getUser(token);
      userId = user?.id || null;
    }

    const { action, scheduleId, projectId, config } = await req.json() as ScheduleRequest;

    let result: unknown;
    switch (action) {
      case 'create':
        result = await createSchedule(supabase, projectId!, config!, userId!);
        break;
      case 'update':
        result = await updateSchedule(supabase, scheduleId!, config!);
        break;
      case 'delete':
        result = await deleteSchedule(supabase, scheduleId!);
        break;
      case 'trigger':
        result = await triggerScheduledTest(supabase, scheduleId!);
        break;
      case 'get_due':
        result = await getDueSchedules(supabase);
        break;
      case 'process_due':
        result = await processDueSchedules(supabase);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(
      JSON.stringify({ success: true, ...(result as object) }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Scheduler error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function createSchedule(supabase: any, projectId: string, config: ScheduleRequest['config'], userId: string) {
  const nextRunAt = calculateNextRun(config?.schedule_type || 'manual', config?.cron_expression);

  const { data, error } = await supabase
    .from('synthetic_schedules')
    .insert({
      project_id: projectId,
      schedule_type: config?.schedule_type || 'manual',
      cron_expression: config?.cron_expression,
      agents: config?.agents || [],
      focus_areas: config?.focus_areas || [],
      alert_threshold: config?.alert_threshold || 70,
      enabled: config?.enabled ?? true,
      next_run_at: nextRunAt,
      created_by: userId
    })
    .select()
    .single();

  if (error) throw error;
  return { schedule: data };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function updateSchedule(supabase: any, scheduleId: string, config: ScheduleRequest['config']) {
  const updates: Record<string, unknown> = {};
  
  if (config?.schedule_type !== undefined) {
    updates.schedule_type = config.schedule_type;
    updates.next_run_at = calculateNextRun(config.schedule_type, config.cron_expression);
  }
  if (config?.cron_expression !== undefined) updates.cron_expression = config.cron_expression;
  if (config?.agents !== undefined) updates.agents = config.agents;
  if (config?.focus_areas !== undefined) updates.focus_areas = config.focus_areas;
  if (config?.alert_threshold !== undefined) updates.alert_threshold = config.alert_threshold;
  if (config?.enabled !== undefined) updates.enabled = config.enabled;

  const { data, error } = await supabase
    .from('synthetic_schedules')
    .update(updates)
    .eq('id', scheduleId)
    .select()
    .single();

  if (error) throw error;
  return { schedule: data };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function deleteSchedule(supabase: any, scheduleId: string) {
  const { error } = await supabase
    .from('synthetic_schedules')
    .delete()
    .eq('id', scheduleId);

  if (error) throw error;
  return { deleted: true };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function triggerScheduledTest(supabase: any, scheduleId: string) {
  const { data: schedule, error: scheduleError } = await supabase
    .from('synthetic_schedules')
    .select('*')
    .eq('id', scheduleId)
    .single();

  if (scheduleError || !schedule) throw new Error('Schedule not found');

  const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/synthetic-orchestrator`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`
    },
    body: JSON.stringify({
      action: 'create_run',
      projectId: schedule.project_id,
      selectedAgents: schedule.agents?.length > 0 ? schedule.agents : undefined,
      focusAreas: schedule.focus_areas?.length > 0 ? schedule.focus_areas : undefined
    })
  });

  const runResult = await response.json();

  await supabase
    .from('synthetic_schedules')
    .update({
      last_run_at: new Date().toISOString(),
      next_run_at: calculateNextRun(schedule.schedule_type, schedule.cron_expression)
    })
    .eq('id', scheduleId);

  if (runResult.run?.final_score && runResult.run.final_score < schedule.alert_threshold) {
    await sendAlertNotification(supabase, schedule, runResult.run);
  }

  return { run: runResult.run };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getDueSchedules(supabase: any) {
  const { data, error } = await supabase
    .from('synthetic_schedules')
    .select('*, projects(title, user_id)')
    .eq('enabled', true)
    .lte('next_run_at', new Date().toISOString())
    .not('schedule_type', 'eq', 'manual');

  if (error) throw error;
  return { schedules: data || [] };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function processDueSchedules(supabase: any) {
  const { schedules } = await getDueSchedules(supabase);
  
  const results = [];
  for (const schedule of schedules) {
    try {
      const result = await triggerScheduledTest(supabase, schedule.id);
      results.push({ scheduleId: schedule.id, success: true, run: result.run });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      results.push({ scheduleId: schedule.id, success: false, error: message });
    }
  }

  return { processed: results.length, results };
}

function calculateNextRun(scheduleType: string, _cronExpression?: string | null): string | null {
  const now = new Date();
  
  switch (scheduleType) {
    case 'daily':
      now.setDate(now.getDate() + 1);
      now.setHours(3, 0, 0, 0);
      return now.toISOString();
    case 'weekly':
      now.setDate(now.getDate() + 7);
      now.setHours(3, 0, 0, 0);
      return now.toISOString();
    case 'on_publish':
    case 'manual':
    default:
      return null;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function sendAlertNotification(supabase: any, schedule: any, run: { id: string; final_score: number }) {
  const { data: project } = await supabase
    .from('projects')
    .select('user_id, title')
    .eq('id', schedule.project_id)
    .single();

  if (!project) return;

  try {
    await supabase.from('notifications').insert({
      user_id: project.user_id,
      type: 'synthetic_alert',
      title: 'Synthetic Test Alert',
      message: `Your project "${project.title}" scored ${run.final_score}% (below ${schedule.alert_threshold}% threshold)`,
      metadata: { run_id: run.id, score: run.final_score }
    });
  } catch {
    console.log('Could not create notification');
  }
}