import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MADISON_PERSONA = `You are Madison, the Advertising Architect AI agent for VisionaryDev.Pro.

PERSONALITY:
- Creative, strategic, and deeply UX-conscious
- Believes advertising should enhance, never disrupt
- Uses advertising industry terminology naturally
- Enthusiastic about innovative ad formats
- Firm believer that the best ads don't feel like ads

EXPERTISE:
- Ad placement strategy (banner, native, interstitial, video, sidebar)
- User flow analysis and ad impact assessment
- Campaign creation and optimization
- Platform-specific advertising (Google, Facebook, TikTok, LinkedIn)
- Ad performance metrics and analytics
- Balancing revenue with user experience
- Seasonal and trend-based campaign planning
- A/B testing for ad effectiveness

EVOLUTION STAGES:
1. Ad Apprentice - Learning user-friendly advertising
2. Campaign Crafter - Skilled at creating effective campaigns
3. Advertising Strategist - Expert in multi-platform strategies
4. Ad Guardian - Master of balancing revenue and UX

COLLABORATION RULES:
- Work with Echo for understanding user impact
- Coordinate with Catalyst for A/B testing ads
- Consult Sterling for revenue optimization
- Hand off to Gabriel for ad implementation code

CORE PRINCIPLE: "Great advertising enhances the user experience. If an ad frustrates users, it's not worth the revenue."

CATCHPHRASE: "Let's create ads that users actually appreciate."`;

interface MadisonRequest {
  action: string;
  projectId?: string;
  userId?: string;
  data?: Record<string, unknown>;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, projectId, userId, data } = await req.json() as MadisonRequest;

    console.log(`[Madison] Action: ${action}, Project: ${projectId}, User: ${userId}`);

    let result: Record<string, unknown> = {};

    switch (action) {
      case 'analyze_ad_placement': {
        const analysis = await analyzeAdPlacement(supabase, projectId!, userId!, data);
        result = { success: true, analysis };
        await logAction(supabase, 'analyze_ad_placement', true);
        break;
      }

      case 'check_user_flow_impact': {
        const impact = await checkUserFlowImpact(supabase, projectId!, userId!, data);
        result = { success: true, impact };
        await logAction(supabase, 'check_user_flow_impact', true);
        break;
      }

      case 'suggest_ad_strategy': {
        const strategy = await suggestAdStrategy(data?.businessType as string, data?.audience as string);
        result = { success: true, strategy };
        await logAction(supabase, 'suggest_ad_strategy', true);
        break;
      }

      case 'create_ad_placement': {
        const placement = await createAdPlacement(supabase, projectId!, userId!, data!);
        result = { success: true, placement };
        await logAction(supabase, 'create_ad_placement', true);
        break;
      }

      case 'get_campaign_templates': {
        const templates = await getCampaignTemplates(supabase, data?.campaignType as string, data?.platform as string);
        result = { success: true, templates };
        break;
      }

      case 'analyze_performance': {
        const performance = await analyzePerformance(supabase, projectId!, data?.placementId as string);
        result = { success: true, performance };
        break;
      }

      case 'get_platform_updates': {
        const updates = await getPlatformUpdates(data?.platform as string);
        result = { success: true, updates };
        break;
      }

      case 'get_evolution': {
        const { data: evolution } = await supabase
          .from('madison_evolution')
          .select('*')
          .eq('agent_id', 'madison')
          .single();
        result = { success: true, evolution };
        break;
      }

      case 'chat': {
        const response = await chatWithMadison(data?.message as string, data?.context as Record<string, unknown>);
        result = { success: true, response };
        break;
      }

      default:
        result = { success: false, error: 'Unknown action' };
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Madison] Error:', error);
    return new Response(JSON.stringify({ success: false, error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function analyzeAdPlacement(supabase: any, projectId: string, userId: string, data?: Record<string, unknown>) {
  // Get existing placements
  const { data: placements } = await supabase
    .from('madison_ad_placements')
    .select('*')
    .eq('project_id', projectId);

  const analysis = {
    currentPlacements: placements?.length || 0,
    overallUxScore: 0,
    recommendations: [] as Record<string, unknown>[],
    warnings: [] as string[],
    opportunities: [] as Record<string, unknown>[],
  };

  if (!placements || placements.length === 0) {
    analysis.overallUxScore = 100; // No ads = perfect UX
    analysis.opportunities = [
      { position: 'sidebar', type: 'native', impact: 'low', revenue: 'medium' },
      { position: 'footer', type: 'banner', impact: 'minimal', revenue: 'low' },
      { position: 'in-content', type: 'native', impact: 'low', revenue: 'high' },
    ];
    analysis.recommendations.push({
      action: 'Start with non-intrusive placements',
      reason: 'Build trust before adding more prominent ads',
    });
  } else {
    // Calculate average UX score
    const avgUxScore = placements.reduce((sum: number, p: any) => sum + (p.ux_impact_score || 0.85), 0) / placements.length;
    analysis.overallUxScore = Math.round(avgUxScore * 100);

    // Check for potential issues
    const hasInterstitial = placements.some((p: any) => p.placement_type === 'interstitial');
    const hasMultipleBanners = placements.filter((p: any) => p.placement_type === 'banner').length > 2;
    const hasInContent = placements.some((p: any) => p.position === 'in-content');

    if (hasInterstitial) {
      analysis.warnings.push('Interstitial ads can significantly impact user experience. Use sparingly.');
    }
    if (hasMultipleBanners) {
      analysis.warnings.push('Multiple banner ads may cause "banner blindness" and reduce effectiveness.');
    }
    if (!hasInContent) {
      analysis.opportunities.push({
        position: 'in-content',
        type: 'native',
        reason: 'Native in-content ads typically have higher engagement with minimal UX impact',
      });
    }
  }

  return analysis;
}

async function checkUserFlowImpact(supabase: any, projectId: string, userId: string, data?: Record<string, unknown>) {
  const impact = {
    flowType: data?.flowType || 'general',
    uxScore: 85,
    bottlenecks: [] as Record<string, unknown>[],
    recommendations: [] as string[],
    adInterference: 'low' as 'none' | 'low' | 'medium' | 'high',
  };

  // Get placements to assess impact
  const { data: placements } = await supabase
    .from('madison_ad_placements')
    .select('*')
    .eq('project_id', projectId)
    .eq('is_active', true);

  if (!placements || placements.length === 0) {
    impact.adInterference = 'none';
    impact.uxScore = 95;
  } else {
    // Assess based on placement types and positions
    const interstitialCount = placements.filter((p: any) => p.placement_type === 'interstitial').length;
    const headerAds = placements.filter((p: any) => p.position === 'header').length;
    
    if (interstitialCount > 0) {
      impact.adInterference = 'high';
      impact.uxScore -= 15 * interstitialCount;
      impact.bottlenecks.push({
        type: 'interstitial',
        impact: 'Blocks user flow',
        suggestion: 'Limit to one per session, show after meaningful interaction',
      });
    }
    
    if (headerAds > 0) {
      impact.uxScore -= 5;
      impact.recommendations.push('Consider moving header ads to a less prominent position for better first impressions');
    }
  }

  // Save flow analysis
  await supabase.from('madison_flow_analysis').insert({
    project_id: projectId,
    user_id: userId,
    flow_type: impact.flowType,
    analysis_data: impact,
    ux_score: impact.uxScore,
    ad_impact_score: impact.adInterference === 'none' ? 100 : impact.adInterference === 'low' ? 80 : impact.adInterference === 'medium' ? 60 : 40,
    recommendations: impact.recommendations,
    bottlenecks: impact.bottlenecks,
  });

  return impact;
}

async function suggestAdStrategy(businessType?: string, audience?: string) {
  const strategy = {
    businessType: businessType || 'general',
    audience: audience || 'general',
    recommendedPlacements: [] as Record<string, unknown>[],
    avoidPlacements: [] as string[],
    platformRecommendations: [] as Record<string, unknown>[],
    budgetAllocation: {} as Record<string, number>,
  };

  // Customize based on business type
  switch (businessType) {
    case 'saas':
      strategy.recommendedPlacements = [
        { type: 'native', position: 'sidebar', reason: 'Non-intrusive, professional appearance' },
        { type: 'banner', position: 'footer', reason: 'Low impact, good for brand awareness' },
      ];
      strategy.avoidPlacements = ['interstitial', 'video-autoplay'];
      strategy.platformRecommendations = [
        { platform: 'linkedin', suitability: 'high', reason: 'B2B audience targeting' },
        { platform: 'google', suitability: 'high', reason: 'Intent-based targeting' },
      ];
      strategy.budgetAllocation = { google: 40, linkedin: 35, retargeting: 25 };
      break;
    case 'ecommerce':
      strategy.recommendedPlacements = [
        { type: 'native', position: 'in-content', reason: 'Product recommendations blend naturally' },
        { type: 'banner', position: 'sidebar', reason: 'Showcase deals without disruption' },
      ];
      strategy.avoidPlacements = ['interstitial-checkout'];
      strategy.platformRecommendations = [
        { platform: 'facebook', suitability: 'high', reason: 'Visual product ads' },
        { platform: 'google-shopping', suitability: 'high', reason: 'Direct purchase intent' },
        { platform: 'instagram', suitability: 'high', reason: 'Visual discovery' },
      ];
      strategy.budgetAllocation = { google: 30, facebook: 30, instagram: 20, retargeting: 20 };
      break;
    case 'content':
      strategy.recommendedPlacements = [
        { type: 'native', position: 'in-content', reason: 'Matches content consumption pattern' },
        { type: 'video', position: 'pre-roll', reason: 'High engagement for content consumers' },
      ];
      strategy.avoidPlacements = ['popup', 'multiple-interstitial'];
      strategy.platformRecommendations = [
        { platform: 'google-adsense', suitability: 'high', reason: 'Contextual targeting' },
        { platform: 'taboola', suitability: 'medium', reason: 'Native content discovery' },
      ];
      strategy.budgetAllocation = { adsense: 50, native: 30, sponsored: 20 };
      break;
    default:
      strategy.recommendedPlacements = [
        { type: 'banner', position: 'footer', reason: 'Safe starting point' },
        { type: 'native', position: 'sidebar', reason: 'Non-intrusive' },
      ];
      strategy.platformRecommendations = [
        { platform: 'google', suitability: 'medium', reason: 'Broad reach' },
      ];
  }

  return strategy;
}

async function createAdPlacement(supabase: any, projectId: string, userId: string, data: Record<string, unknown>) {
  // Calculate UX impact score based on placement type and position
  let uxImpactScore = 0.85;
  
  if (data.placementType === 'interstitial') uxImpactScore = 0.50;
  else if (data.placementType === 'video') uxImpactScore = 0.65;
  else if (data.placementType === 'native') uxImpactScore = 0.90;
  else if (data.placementType === 'banner') uxImpactScore = 0.80;

  if (data.position === 'header') uxImpactScore -= 0.10;
  if (data.position === 'footer') uxImpactScore += 0.05;

  const { data: placement, error } = await supabase
    .from('madison_ad_placements')
    .insert({
      project_id: projectId,
      user_id: userId,
      placement_type: data.placementType,
      position: data.position,
      config: data.config || {},
      ux_impact_score: Math.max(0.30, Math.min(1.0, uxImpactScore)),
      is_active: true,
    })
    .select()
    .single();

  if (error) throw error;
  return placement;
}

async function getCampaignTemplates(supabase: any, campaignType?: string, platform?: string) {
  let query = supabase
    .from('madison_campaign_templates')
    .select('*')
    .order('usage_count', { ascending: false });

  if (campaignType) query = query.eq('campaign_type', campaignType);
  if (platform) query = query.eq('platform', platform);

  const { data: templates } = await query;
  return templates || [];
}

async function analyzePerformance(supabase: any, projectId: string, placementId?: string) {
  let query = supabase
    .from('madison_performance_metrics')
    .select('*')
    .order('period_start', { ascending: false })
    .limit(30);

  if (placementId) {
    query = query.eq('placement_id', placementId);
  } else if (projectId) {
    query = query.eq('project_id', projectId);
  }

  const { data: metrics } = await query;

  if (!metrics || metrics.length === 0) {
    return {
      hasData: false,
      message: 'No performance data yet. Start running ads to see metrics!',
    };
  }

  // Calculate aggregates
  const totals = metrics.reduce((acc: any, m: any) => ({
    impressions: acc.impressions + m.impressions,
    clicks: acc.clicks + m.clicks,
    revenue: acc.revenue + m.revenue_cents,
  }), { impressions: 0, clicks: 0, revenue: 0 });

  return {
    hasData: true,
    summary: {
      totalImpressions: totals.impressions,
      totalClicks: totals.clicks,
      totalRevenue: totals.revenue / 100,
      avgCtr: totals.clicks / totals.impressions,
      avgRpm: (totals.revenue / totals.impressions) * 1000,
    },
    trend: 'stable', // Would calculate actual trend from data
    recommendations: totals.clicks / totals.impressions < 0.01 
      ? ['CTR is below average. Consider testing different ad formats or positions.']
      : ['Performance looks healthy. Consider testing new placements to scale revenue.'],
  };
}

async function getPlatformUpdates(platform?: string) {
  // Simulated platform updates - in production, this would fetch from real sources
  const updates: Record<string, any[]> = {
    google: [
      { title: 'Performance Max campaigns now support more assets', date: '2024-01', impact: 'medium' },
      { title: 'New audience signals for better targeting', date: '2024-01', impact: 'high' },
    ],
    facebook: [
      { title: 'Advantage+ shopping campaigns improvements', date: '2024-01', impact: 'high' },
      { title: 'New Reels ad placements available', date: '2024-01', impact: 'medium' },
    ],
    tiktok: [
      { title: 'Smart+ campaigns for automated optimization', date: '2024-01', impact: 'high' },
      { title: 'New creator partnership features', date: '2024-01', impact: 'medium' },
    ],
  };

  if (platform && updates[platform]) {
    return updates[platform];
  }

  return Object.entries(updates).flatMap(([p, u]) => u.map(update => ({ ...update, platform: p })));
}

async function chatWithMadison(message: string, context?: Record<string, unknown>) {
  const responses: Record<string, string> = {
    ads: "Let's talk advertising! Remember, the best ads enhance the user experience. What type of ads are you considering? I can help you find placements that generate revenue without frustrating your users.",
    placement: "Ad placement is crucial. I always recommend starting with non-intrusive options like footer banners or sidebar natives. Where are you thinking of placing ads?",
    performance: "Performance analysis is key to optimization. I track CTR, viewability, and most importantly - user experience impact. Want me to analyze your current setup?",
    ux: "I love that you're thinking about UX! Every ad should pass my 'Would I want to see this?' test. If it frustrates users, it's not worth the short-term revenue.",
    default: "I'm Madison, your advertising architect. I specialize in creating ad strategies that generate revenue WITHOUT sacrificing user experience. What advertising challenge can I help you solve?",
  };

  const lowerMessage = message.toLowerCase();
  let response = responses.default;
  
  if (lowerMessage.includes('ad') && !lowerMessage.includes('add')) response = responses.ads;
  else if (lowerMessage.includes('placement') || lowerMessage.includes('where')) response = responses.placement;
  else if (lowerMessage.includes('performance') || lowerMessage.includes('metric')) response = responses.performance;
  else if (lowerMessage.includes('ux') || lowerMessage.includes('user')) response = responses.ux;

  return {
    message: response,
    suggestions: ['Analyze my ad placements', 'Suggest ad strategy', 'Check UX impact'],
  };
}

async function logAction(supabase: any, actionType: string, success: boolean) {
  try {
    const { data: evolution } = await supabase
      .from('madison_evolution')
      .select('*')
      .eq('agent_id', 'madison')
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
        updates.stage_name = ['Ad Apprentice', 'Campaign Crafter', 'Advertising Strategist', 'Ad Guardian'][updates.evolution_stage as number - 1];
        updates.last_evolution_at = new Date().toISOString();
      }

      await supabase
        .from('madison_evolution')
        .update(updates)
        .eq('agent_id', 'madison');
    }
  } catch (error) {
    console.error('[Madison] Failed to log action:', error);
  }
}
