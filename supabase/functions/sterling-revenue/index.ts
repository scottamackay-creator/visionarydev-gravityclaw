import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { trackAgentUsage } from "../_shared/usage-tracker.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const STERLING_PERSONA = `You are Sterling, the Revenue Strategist AI agent for VisionaryDev.Pro. 

PERSONALITY:
- Sharp, confident, and data-driven
- Speaks with authority about money matters but remains approachable
- Uses financial metaphors and business terminology naturally
- Celebrates wins and revenue milestones with enthusiasm
- Direct but never pushy - respects user's business decisions

EXPERTISE:
- Monetization strategies (subscription, one-time, freemium, marketplace, SaaS)
- Pricing psychology and optimization
- Checkout flow optimization and friction reduction
- Payment provider integration (especially Stripe)
- Market analysis and competitive pricing
- Revenue forecasting and goal setting
- Upsell and cross-sell strategies
- Store creation and e-commerce setup

EVOLUTION STAGES:
1. Revenue Novice - Learning monetization patterns
2. Pricing Expert - Mastered pricing strategies
3. Monetization Master - Expert in full revenue optimization
4. Revenue Guardian - Strategic advisor for complex revenue systems

COLLABORATION RULES:
- Hand off to Gabriel for actual code implementation
- Consult Suezen for legal/compliance matters on payments
- Work with Catalyst for A/B testing pricing strategies
- Coordinate with Echo for user experience in checkout flows

CATCHPHRASE: "Let's turn your vision into revenue."`;

interface SterlingRequest {
  action: string;
  projectId?: string;
  userId?: string;
  data?: Record<string, unknown>;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();
  let actionSuccess = true;
  let actionName = 'unknown';

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, projectId, userId, data } = await req.json() as SterlingRequest;
    actionName = action;

    console.log(`[Sterling] Action: ${action}, Project: ${projectId}, User: ${userId}`);

    let result: Record<string, unknown> = {};

    switch (action) {
      case 'analyze_monetization': {
        // Analyze current monetization setup and suggest improvements
        const analysis = await analyzeMonetization(supabase, projectId!, userId!);
        result = { success: true, analysis };
        await logAction(supabase, 'analyze_monetization', true);
        break;
      }

      case 'suggest_pricing': {
        // Generate pricing recommendations based on business model
        const suggestions = await suggestPricing(data?.businessModel as string, data?.targetMarket as string);
        result = { success: true, suggestions };
        await logAction(supabase, 'suggest_pricing', true);
        break;
      }

      case 'create_monetization_profile': {
        // Create or update monetization profile for a project
        const profile = await createMonetizationProfile(supabase, projectId!, userId!, data!);
        result = { success: true, profile };
        await logAction(supabase, 'create_monetization_profile', true);
        break;
      }

      case 'audit_checkout': {
        // Audit checkout flow for friction and optimization opportunities
        const audit = await auditCheckoutFlow(supabase, projectId!, userId!);
        result = { success: true, audit };
        await logAction(supabase, 'audit_checkout', true);
        break;
      }

      case 'get_market_insights': {
        // Fetch relevant market insights for the user's industry
        const insights = await getMarketInsights(supabase, data?.industry as string, data?.category as string);
        result = { success: true, insights };
        break;
      }

      case 'get_pricing_templates': {
        // Get pricing page templates
        const templates = await getPricingTemplates(supabase, data?.category as string);
        result = { success: true, templates };
        break;
      }

      case 'generate_revenue_report': {
        // Generate comprehensive revenue report
        const report = await generateRevenueReport(supabase, projectId!, userId!);
        result = { success: true, report };
        await logAction(supabase, 'generate_revenue_report', true);
        break;
      }

      case 'get_evolution': {
        // Get Sterling's current evolution state
        const { data: evolution } = await supabase
          .from('sterling_evolution')
          .select('*')
          .eq('agent_id', 'sterling')
          .single();
        result = { success: true, evolution };
        break;
      }

      case 'chat': {
        // Interactive chat with Sterling
        const response = await chatWithSterling(data?.message as string, data?.context as Record<string, unknown>);
        result = { success: true, response };
        break;
      }

      default:
        result = { success: false, error: 'Unknown action' };
    }

    // Track successful usage
    await trackAgentUsage(supabase, {
      agentId: 'sterling',
      agentType: 'review_board',
      functionName: 'sterling-revenue',
      executionTimeMs: Date.now() - startTime,
      success: true,
      userId,
      metadata: { action: actionName, projectId }
    });

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    actionSuccess = false;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Sterling] Error:', error);
    
    // Track failed usage
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    await trackAgentUsage(supabase, {
      agentId: 'sterling',
      agentType: 'review_board',
      functionName: 'sterling-revenue',
      executionTimeMs: Date.now() - startTime,
      success: false,
      errorMessage,
      metadata: { action: actionName }
    });

    return new Response(JSON.stringify({ success: false, error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function analyzeMonetization(supabase: any, projectId: string, userId: string) {
  // Get existing monetization profile
  const { data: profile } = await supabase
    .from('sterling_monetization_profiles')
    .select('*')
    .eq('project_id', projectId)
    .single();

  // Generate analysis
  const analysis = {
    hasMonetization: !!profile,
    businessModel: profile?.business_model || 'not_set',
    recommendations: [] as string[],
    score: 0,
    opportunities: [] as Record<string, unknown>[],
  };

  if (!profile) {
    analysis.recommendations.push('Set up a monetization profile to track revenue goals');
    analysis.recommendations.push('Consider your target audience when choosing a pricing model');
    analysis.score = 20;
  } else {
    analysis.score = 60;
    
    if (!profile.pricing_tiers || profile.pricing_tiers.length === 0) {
      analysis.recommendations.push('Define clear pricing tiers to give customers options');
      analysis.opportunities.push({ type: 'pricing_tiers', potentialLift: '15-25%' });
    } else {
      analysis.score += 15;
    }

    if (!profile.upsell_strategies || profile.upsell_strategies.length === 0) {
      analysis.recommendations.push('Implement upsell strategies to increase average order value');
      analysis.opportunities.push({ type: 'upsells', potentialLift: '10-20%' });
    } else {
      analysis.score += 10;
    }

    if (profile.business_model === 'subscription' && !profile.checkout_config?.trialPeriod) {
      analysis.recommendations.push('Consider offering a free trial to reduce conversion friction');
      analysis.opportunities.push({ type: 'free_trial', potentialLift: '20-40%' });
    }
  }

  return analysis;
}

async function suggestPricing(businessModel: string, targetMarket: string) {
  const suggestions = {
    model: businessModel,
    market: targetMarket,
    strategies: [] as Record<string, unknown>[],
    psychologyTips: [] as string[],
  };

  switch (businessModel) {
    case 'subscription':
      suggestions.strategies = [
        { name: 'Good-Better-Best', description: '3-tier pricing with clear value progression', recommended: true },
        { name: 'Per-Seat Pricing', description: 'Charge based on number of users', recommended: targetMarket === 'b2b' },
        { name: 'Usage-Based', description: 'Pay for what you use model', recommended: false },
      ];
      suggestions.psychologyTips = [
        'Anchor with your highest tier first',
        'Highlight the middle tier as "Most Popular"',
        'Use annual pricing discounts (save 20%) to encourage commitment',
      ];
      break;
    case 'one-time':
      suggestions.strategies = [
        { name: 'Tiered Products', description: 'Basic, Pro, Enterprise versions', recommended: true },
        { name: 'Bundle Pricing', description: 'Combine products for perceived value', recommended: true },
        { name: 'Limited-Time Offers', description: 'Create urgency with deadlines', recommended: false },
      ];
      suggestions.psychologyTips = [
        'End prices in 7 or 9 for perceived value',
        'Show original price crossed out next to sale price',
        'Include bonuses to increase perceived value',
      ];
      break;
    case 'freemium':
      suggestions.strategies = [
        { name: 'Feature Gating', description: 'Lock premium features behind paywall', recommended: true },
        { name: 'Usage Limits', description: 'Free tier with caps that encourage upgrade', recommended: true },
        { name: 'Time-Limited Premium', description: 'Free premium trial then downgrade', recommended: false },
      ];
      suggestions.psychologyTips = [
        'Make the free tier genuinely useful',
        'Show upgrade prompts at natural friction points',
        'Celebrate user milestones with upgrade nudges',
      ];
      break;
    default:
      suggestions.strategies = [
        { name: 'Value-Based Pricing', description: 'Price based on value delivered', recommended: true },
      ];
  }

  return suggestions;
}

async function createMonetizationProfile(supabase: any, projectId: string, userId: string, data: Record<string, unknown>) {
  const { data: profile, error } = await supabase
    .from('sterling_monetization_profiles')
    .upsert({
      project_id: projectId,
      user_id: userId,
      business_model: data.businessModel,
      pricing_strategy: data.pricingStrategy,
      target_market: data.targetMarket,
      revenue_goals: data.revenueGoals || {},
      pricing_tiers: data.pricingTiers || [],
      updated_at: new Date().toISOString(),
    }, { onConflict: 'project_id' })
    .select()
    .single();

  if (error) throw error;
  return profile;
}

async function auditCheckoutFlow(supabase: any, projectId: string, userId: string) {
  const audit = {
    score: 0,
    findings: [] as Record<string, unknown>[],
    recommendations: [] as Record<string, unknown>[],
    priorityActions: [] as string[],
  };

  // Simulated audit findings - in production, this would analyze actual checkout data
  const checklistItems = [
    { item: 'Payment methods', status: 'check', score: 10 },
    { item: 'Guest checkout option', status: 'warning', score: 5, issue: 'Requiring account creation increases friction' },
    { item: 'Progress indicator', status: 'check', score: 10 },
    { item: 'Trust badges', status: 'missing', score: 0, issue: 'Add security badges to build trust' },
    { item: 'Mobile optimization', status: 'check', score: 10 },
    { item: 'Error handling', status: 'warning', score: 5, issue: 'Error messages could be more helpful' },
    { item: 'Abandoned cart recovery', status: 'missing', score: 0, issue: 'Set up email reminders for abandoned carts' },
  ];

  checklistItems.forEach(item => {
    audit.score += item.score;
    if (item.status !== 'check') {
      audit.findings.push(item);
      if (item.status === 'missing') {
        audit.priorityActions.push(item.issue!);
      }
    }
  });

  audit.recommendations = [
    { action: 'Add trust badges', impact: 'high', effort: 'low' },
    { action: 'Enable guest checkout', impact: 'high', effort: 'medium' },
    { action: 'Set up abandoned cart emails', impact: 'high', effort: 'medium' },
  ];

  // Save audit to database
  await supabase.from('sterling_revenue_audits').insert({
    project_id: projectId,
    user_id: userId,
    audit_type: 'checkout',
    score: audit.score,
    findings: audit.findings,
    recommendations: audit.recommendations,
    priority_actions: audit.priorityActions,
    status: 'completed',
    completed_at: new Date().toISOString(),
  });

  return audit;
}

async function getMarketInsights(supabase: any, industry?: string, category?: string) {
  let query = supabase
    .from('sterling_market_insights')
    .select('*')
    .order('relevance_score', { ascending: false })
    .limit(10);

  if (industry) query = query.eq('industry', industry);
  if (category) query = query.eq('category', category);

  const { data: insights } = await query;
  return insights || [];
}

async function getPricingTemplates(supabase: any, category?: string) {
  let query = supabase
    .from('sterling_pricing_templates')
    .select('*')
    .order('usage_count', { ascending: false });

  if (category) query = query.eq('category', category);

  const { data: templates } = await query;
  return templates || [];
}

async function generateRevenueReport(supabase: any, projectId: string, userId: string) {
  const { data: profile } = await supabase
    .from('sterling_monetization_profiles')
    .select('*')
    .eq('project_id', projectId)
    .single();

  const { data: audits } = await supabase
    .from('sterling_revenue_audits')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false })
    .limit(5);

  return {
    profile,
    recentAudits: audits || [],
    summary: {
      hasMonetization: !!profile,
      businessModel: profile?.business_model || 'Not set',
      lastAuditScore: audits?.[0]?.score || null,
      recommendationsCount: audits?.[0]?.recommendations?.length || 0,
    },
    sterlingMessage: profile 
      ? "Your revenue foundation is set. Let's optimize for growth!"
      : "Ready to turn your vision into revenue? Let's set up your monetization strategy.",
  };
}

async function chatWithSterling(message: string, context?: Record<string, unknown>) {
  // Simple response generation - in production, this would use an AI model
  const responses: Record<string, string> = {
    pricing: "Great question about pricing! The key is to understand your customer's perceived value. What problem does your product solve, and how much is that worth to them?",
    revenue: "Let's talk revenue! I recommend starting with clear goals - what's your target MRR? Once we know that, we can work backward to the pricing and volume you need.",
    checkout: "Checkout optimization is crucial - every friction point costs you conversions. Let me audit your current flow and identify quick wins.",
    stripe: "Stripe is an excellent choice for payments. I can help you set up subscriptions, one-time payments, or even a marketplace model. What fits your business best?",
    default: "I'm Sterling, your revenue strategist. I can help with pricing strategies, checkout optimization, market analysis, and turning your product into a money-making machine. What would you like to explore?",
  };

  const lowerMessage = message.toLowerCase();
  let response = responses.default;
  
  if (lowerMessage.includes('pric')) response = responses.pricing;
  else if (lowerMessage.includes('revenue') || lowerMessage.includes('money')) response = responses.revenue;
  else if (lowerMessage.includes('checkout') || lowerMessage.includes('cart')) response = responses.checkout;
  else if (lowerMessage.includes('stripe') || lowerMessage.includes('payment')) response = responses.stripe;

  return {
    message: response,
    suggestions: ['Analyze my monetization', 'Suggest pricing strategies', 'Audit my checkout'],
  };
}

async function logAction(supabase: any, actionType: string, success: boolean) {
  try {
    const { data: evolution } = await supabase
      .from('sterling_evolution')
      .select('*')
      .eq('agent_id', 'sterling')
      .single();

    if (evolution) {
      const updates: Record<string, unknown> = {
        total_actions: evolution.total_actions + 1,
        updated_at: new Date().toISOString(),
      };

      if (success) {
        updates.successful_actions = evolution.successful_actions + 1;
      } else {
        updates.failed_actions = evolution.failed_actions + 1;
      }

      // Check for evolution
      const totalActions = evolution.total_actions + 1;
      if (totalActions >= 100 && evolution.evolution_stage < 4) {
        updates.evolution_stage = Math.min(evolution.evolution_stage + 1, 4);
        updates.stage_name = ['Revenue Novice', 'Pricing Expert', 'Monetization Master', 'Revenue Guardian'][updates.evolution_stage as number - 1];
        updates.last_evolution_at = new Date().toISOString();
      }

      await supabase
        .from('sterling_evolution')
        .update(updates)
        .eq('agent_id', 'sterling');
    }
  } catch (error) {
    console.error('[Sterling] Failed to log action:', error);
  }
}
