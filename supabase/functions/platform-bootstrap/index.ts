import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { admin_email, admin_password, platform_name } = await req.json();

    if (!admin_email || !admin_password) {
      return new Response(
        JSON.stringify({ error: 'Admin email and password required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const results: { step: string; success: boolean; message: string }[] = [];

    // 1. Check if platform is already bootstrapped
    const { data: existingConfig } = await supabase
      .from('platform_config')
      .select('key')
      .eq('key', 'platform.initialized')
      .single();

    if (existingConfig) {
      return new Response(
        JSON.stringify({ 
          error: 'Platform already initialized',
          message: 'This platform has already been bootstrapped.'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Create admin user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: admin_email,
      password: admin_password,
      email_confirm: true
    });

    if (authError) {
      results.push({ step: 'create_admin_user', success: false, message: authError.message });
    } else {
      results.push({ step: 'create_admin_user', success: true, message: `Admin user created: ${admin_email}` });

      // 3. Create admin profile
      await supabase.from('profiles').insert({
        user_id: authData.user.id,
        display_name: 'Platform Admin',
        subscription_tier: 'enterprise',
        credits_balance: 999999,
        skill_level: 'advanced'
      });

      // 4. Assign admin role
      await supabase.from('user_roles').insert({
        user_id: authData.user.id,
        role: 'admin'
      });

      results.push({ step: 'assign_admin_role', success: true, message: 'Admin role assigned' });
    }

    // 5. Initialize platform config
    const platformConfigs = [
      { key: 'platform.initialized', value: true, category: 'system', description: 'Platform initialization flag' },
      { key: 'platform.name', value: platform_name || 'VisionaryDev', category: 'branding', description: 'Platform name' },
      { key: 'platform.version', value: '1.0.0', category: 'system', description: 'Platform version' },
      { key: 'platform.initialized_at', value: new Date().toISOString(), category: 'system', description: 'Initialization timestamp' },
      { key: 'features.ai_enabled', value: true, category: 'features', description: 'AI features toggle' },
      { key: 'features.cloning_enabled', value: true, category: 'features', description: 'Website cloning toggle' },
      { key: 'features.templates_enabled', value: true, category: 'features', description: 'Template marketplace toggle' },
      { key: 'maintenance.mode', value: false, category: 'maintenance', description: 'Maintenance mode toggle' },
    ];

    for (const config of platformConfigs) {
      await supabase.from('platform_config').upsert({
        key: config.key,
        value: JSON.stringify(config.value),
        category: config.category,
        description: config.description
      });
    }

    results.push({ step: 'initialize_config', success: true, message: `${platformConfigs.length} config values set` });

    // 6. Create default templates
    const defaultTemplates = [
      {
        name: 'Blank Canvas',
        category: 'starter',
        description: 'Start from scratch with a blank project',
        html_template: '<!DOCTYPE html><html><head><title>My Project</title></head><body><h1>Welcome</h1></body></html>',
        is_public: true
      },
      {
        name: 'Landing Page',
        category: 'business',
        description: 'Modern landing page template',
        html_template: '<!DOCTYPE html><html><head><title>Landing Page</title></head><body><header><nav></nav></header><main><section class="hero"></section></main><footer></footer></body></html>',
        is_public: true
      }
    ];

    const { error: templateError } = await supabase
      .from('component_library')
      .insert(defaultTemplates);

    if (!templateError) {
      results.push({ step: 'create_templates', success: true, message: `${defaultTemplates.length} default templates created` });
    } else {
      results.push({ step: 'create_templates', success: false, message: templateError.message });
    }

    // 7. Log bootstrap event
    await supabase.rpc('log_audit', {
      p_action: 'platform_bootstrap',
      p_actor_id: authData?.user?.id || null,
      p_resource_type: 'platform',
      p_metadata: { 
        platform_name: platform_name || 'VisionaryDev',
        results 
      }
    });

    const allSuccess = results.every(r => r.success);

    return new Response(
      JSON.stringify({
        success: allSuccess,
        message: allSuccess ? 'Platform bootstrapped successfully' : 'Platform bootstrap completed with errors',
        results,
        admin_email: admin_email
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Bootstrap error:', error);
    return new Response(
      JSON.stringify({ error: 'Bootstrap failed', details: String(error) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
