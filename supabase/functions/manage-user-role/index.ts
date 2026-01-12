import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type AppRole = 'admin' | 'moderator' | 'user';

const VALID_ROLES: AppRole[] = ['admin', 'moderator', 'user'];

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get auth token from request
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authorization required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with user's auth
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Verify user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid auth token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Service role client for database operations
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Verify the requesting user is an admin
    const { data: adminRole, error: adminRoleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (adminRoleError || adminRole?.role !== 'admin') {
      // Log unauthorized attempt
      await supabaseAdmin.from('security_events').insert({
        event_type: 'access_violation',
        severity: 'high',
        user_id: user.id,
        details: {
          action: 'unauthorized_role_change_attempt',
          source: 'manage-user-role',
          ip: req.headers.get('x-forwarded-for') || 'unknown'
        }
      });

      return new Response(
        JSON.stringify({ error: 'Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { action, targetUserId, newRole } = await req.json();

    // Validate inputs
    if (!targetUserId || typeof targetUserId !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Valid target user ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'update_role') {
      // Validate role
      if (!newRole || !VALID_ROLES.includes(newRole)) {
        return new Response(
          JSON.stringify({ error: 'Invalid role. Must be admin, moderator, or user' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Prevent self-demotion (admins can't remove their own admin role)
      if (targetUserId === user.id && newRole !== 'admin') {
        return new Response(
          JSON.stringify({ error: 'Cannot demote yourself. Ask another admin to do this.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Get current role for audit logging
      const { data: currentRole } = await supabaseAdmin
        .from('user_roles')
        .select('role')
        .eq('user_id', targetUserId)
        .single();

      // Update the role
      const { error: updateError } = await supabaseAdmin
        .from('user_roles')
        .update({ role: newRole })
        .eq('user_id', targetUserId);

      if (updateError) {
        console.error('Error updating role:', updateError);
        return new Response(
          JSON.stringify({ error: 'Failed to update role' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Log the role change
      await supabaseAdmin.from('audit_logs').insert({
        action: 'user_role_updated',
        actor_id: user.id,
        resource_type: 'user_role',
        resource_id: targetUserId,
        changes: {
          previous_role: currentRole?.role || 'unknown',
          new_role: newRole
        },
        metadata: {
          actor_ip: req.headers.get('x-forwarded-for') || 'unknown'
        }
      });

      // Log security event for admin role changes
      if (newRole === 'admin' || currentRole?.role === 'admin') {
        await supabaseAdmin.from('security_events').insert({
          event_type: 'auth_anomaly',
          severity: 'medium',
          user_id: targetUserId,
          details: {
            action: 'admin_role_change',
            changed_by: user.id,
            previous_role: currentRole?.role || 'unknown',
            new_role: newRole,
            ip: req.headers.get('x-forwarded-for') || 'unknown'
          }
        });
      }

      return new Response(
        JSON.stringify({ success: true, role: newRole }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Manage user role error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
