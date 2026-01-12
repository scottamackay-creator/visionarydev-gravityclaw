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

    // Verify admin access
    const authHeader = req.headers.get('Authorization')?.replace('Bearer ', '');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader);
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (roleData?.role !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const exportData: Record<string, any> = {
      export_version: '1.0',
      exported_at: new Date().toISOString(),
      exported_by: user.id,
      platform_name: 'VisionaryDev'
    };

    // Export platform config
    const { data: platformConfig } = await supabase
      .from('platform_config')
      .select('*');
    exportData.platform_config = platformConfig || [];

    // Export templates
    const { data: templates } = await supabase
      .from('admin_templates')
      .select('*');
    exportData.templates = templates || [];

    // Export component library
    const { data: components } = await supabase
      .from('component_library')
      .select('*');
    exportData.component_library = components || [];

    // Export site components
    const { data: siteComponents } = await supabase
      .from('site_components')
      .select('*');
    exportData.site_components = siteComponents || [];

    // Export credit packs
    const { data: creditPacks } = await supabase
      .from('credit_packs')
      .select('*');
    exportData.credit_packs = creditPacks || [];

    // Export redemption codes (without sensitive data)
    const { data: redemptionCodes } = await supabase
      .from('redemption_codes')
      .select('code, code_type, description, is_active, max_uses, current_uses, valid_from, valid_until');
    exportData.redemption_codes = redemptionCodes || [];

    // Export user statistics (anonymized)
    const { data: profiles } = await supabase
      .from('profiles')
      .select('subscription_tier, skill_level, level');
    
    const stats = {
      total_users: profiles?.length || 0,
      by_tier: {
        free: profiles?.filter(p => p.subscription_tier === 'free').length || 0,
        starter: profiles?.filter(p => p.subscription_tier === 'starter').length || 0,
        pro: profiles?.filter(p => p.subscription_tier === 'pro').length || 0,
        enterprise: profiles?.filter(p => p.subscription_tier === 'enterprise').length || 0,
      },
      by_skill: {
        beginner: profiles?.filter(p => p.skill_level === 'beginner').length || 0,
        intermediate: profiles?.filter(p => p.skill_level === 'intermediate').length || 0,
        advanced: profiles?.filter(p => p.skill_level === 'advanced').length || 0,
      }
    };
    exportData.user_statistics = stats;

    // Export security configuration
    const { data: securityConfig } = await supabase
      .from('platform_config')
      .select('*')
      .eq('category', 'security');
    exportData.security_config = securityConfig || [];

    // Log export
    await supabase.rpc('log_audit', {
      p_action: 'platform_export',
      p_actor_id: user.id,
      p_resource_type: 'platform',
      p_metadata: {
        export_size_bytes: JSON.stringify(exportData).length,
        sections_exported: Object.keys(exportData).length
      }
    });

    return new Response(
      JSON.stringify(exportData),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="visionarydev-export-${new Date().toISOString().split('T')[0]}.json"`
        } 
      }
    );

  } catch (error) {
    console.error('Export error:', error);
    return new Response(
      JSON.stringify({ error: 'Export failed', details: String(error) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
