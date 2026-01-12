import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AlertPayload {
  alert_type: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  details?: Record<string, any>;
  channels?: ('email' | 'webhook' | 'database')[];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const payload: AlertPayload = await req.json();
    const channels = payload.channels || ['database'];
    const results: { channel: string; success: boolean; error?: string }[] = [];

    // Always save to database
    if (channels.includes('database')) {
      const { error } = await supabase.rpc('create_system_alert', {
        p_alert_type: payload.alert_type,
        p_severity: payload.severity,
        p_message: payload.message,
        p_details: payload.details || null
      });

      results.push({
        channel: 'database',
        success: !error,
        error: error?.message
      });
    }

    // Send email if configured and critical
    if (channels.includes('email') && payload.severity === 'critical') {
      const { data: emailConfig } = await supabase
        .from('platform_config')
        .select('value')
        .eq('key', 'monitoring.alert_email')
        .single();

      const alertEmail = emailConfig?.value;
      
      if (alertEmail && alertEmail !== 'null') {
        // Use Resend or similar email service
        const resendKey = Deno.env.get('RESEND_API_KEY');
        
        if (resendKey) {
          try {
            const emailResponse = await fetch('https://api.resend.com/emails', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${resendKey}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                from: 'VisionaryDev Alerts <alerts@visionarydev.io>',
                to: alertEmail,
                subject: `[${payload.severity.toUpperCase()}] ${payload.alert_type}: ${payload.message.slice(0, 50)}`,
                html: `
                  <h2>VisionaryDev Security Alert</h2>
                  <p><strong>Type:</strong> ${payload.alert_type}</p>
                  <p><strong>Severity:</strong> ${payload.severity}</p>
                  <p><strong>Message:</strong> ${payload.message}</p>
                  ${payload.details ? `<pre>${JSON.stringify(payload.details, null, 2)}</pre>` : ''}
                  <p><small>Sent at ${new Date().toISOString()}</small></p>
                `
              })
            });

            results.push({
              channel: 'email',
              success: emailResponse.ok,
              error: emailResponse.ok ? undefined : 'Email send failed'
            });
          } catch (e) {
            results.push({
              channel: 'email',
              success: false,
              error: String(e)
            });
          }
        } else {
          results.push({
            channel: 'email',
            success: false,
            error: 'RESEND_API_KEY not configured'
          });
        }
      }
    }

    // Send webhook if configured
    if (channels.includes('webhook')) {
      const { data: webhookConfig } = await supabase
        .from('platform_config')
        .select('value')
        .eq('key', 'monitoring.webhook_url')
        .single();

      const webhookUrl = webhookConfig?.value;

      if (webhookUrl && webhookUrl !== 'null') {
        try {
          const webhookResponse = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...payload,
              timestamp: new Date().toISOString(),
              source: 'VisionaryDev'
            })
          });

          results.push({
            channel: 'webhook',
            success: webhookResponse.ok,
            error: webhookResponse.ok ? undefined : 'Webhook failed'
          });
        } catch (e) {
          results.push({
            channel: 'webhook',
            success: false,
            error: String(e)
          });
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: results.some(r => r.success),
        results,
        alert: payload
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Send alert error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to send alert', details: String(error) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
