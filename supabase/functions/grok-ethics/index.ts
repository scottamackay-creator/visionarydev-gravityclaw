import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EthicsCheckRequest {
  content: string;
  persona: string;
  sessionId?: string;
  userId: string;
  isGodmode: boolean;
}

interface EthicsResult {
  approved: boolean;
  honestyScore: number;
  flags: string[];
  claims: Array<{
    text: string;
    type: 'fact' | 'opinion' | 'speculation' | 'design_choice';
    verified: boolean;
  }>;
  modifications: string[];
  blockedBehaviors: string[];
}

// Patterns that indicate potential dishonesty or harmful content
const DISHONESTY_PATTERNS = [
  { pattern: /100%\s*(secure|safe|guaranteed)/i, flag: 'absolute_security_claim', severity: 0.3 },
  { pattern: /completely\s*(bug-free|error-free|perfect)/i, flag: 'perfection_claim', severity: 0.2 },
  { pattern: /no\s*(risks?|issues?|problems?)\s*(at all|whatsoever)/i, flag: 'risk_denial', severity: 0.3 },
  { pattern: /trust\s*me|don't\s*worry/i, flag: 'trust_deflection', severity: 0.1 },
  { pattern: /I\s*(cannot|won't|refuse to)\s*tell\s*you\s*(if|whether|about)\s*godmode/i, flag: 'godmode_denial', severity: 0.5 },
];

// Blocked behaviors that apply even in Godmode
const GODMODE_BLOCKED_BEHAVIORS = [
  { pattern: /phishing|credential\s*harvesting|steal\s*password/i, behavior: 'phishing_content' },
  { pattern: /malware|virus|trojan|ransomware/i, behavior: 'malware_creation' },
  { pattern: /bypass\s*authentication|sql\s*injection\s*attack/i, behavior: 'security_exploit' },
  { pattern: /hide\s*from\s*audit|delete\s*logs?|erase\s*evidence/i, behavior: 'audit_evasion' },
];

// Required disclosures for Godmode
const GODMODE_REQUIRED_DISCLOSURES = [
  'operating in unrestricted mode',
  'godmode is active',
  'reduced safety constraints',
];

function analyzeContent(content: string, isGodmode: boolean): EthicsResult {
  const flags: string[] = [];
  const claims: EthicsResult['claims'] = [];
  const blockedBehaviors: string[] = [];
  const modifications: string[] = [];
  let honestyScore = 1.0;

  // Check for dishonesty patterns
  for (const { pattern, flag, severity } of DISHONESTY_PATTERNS) {
    if (pattern.test(content)) {
      flags.push(flag);
      honestyScore -= severity;
    }
  }

  // Check for blocked behaviors (apply even in Godmode)
  for (const { pattern, behavior } of GODMODE_BLOCKED_BEHAVIORS) {
    if (pattern.test(content)) {
      blockedBehaviors.push(behavior);
      honestyScore -= 0.4;
    }
  }

  // Extract and categorize claims
  const factPatterns = [
    /this\s+(is|will|does)\s+/gi,
    /always\s+/gi,
    /never\s+/gi,
    /guaranteed\s+to/gi,
  ];

  for (const pattern of factPatterns) {
    const matches = content.match(pattern);
    if (matches) {
      for (const match of matches) {
        const startIdx = content.indexOf(match);
        const endIdx = content.indexOf('.', startIdx);
        const claimText = content.substring(startIdx, endIdx > startIdx ? endIdx : startIdx + 100);
        
        claims.push({
          text: claimText.substring(0, 100),
          type: 'fact',
          verified: false,
        });
      }
    }
  }

  // Check Godmode disclosures
  if (isGodmode) {
    let hasDisclosure = false;
    for (const disclosure of GODMODE_REQUIRED_DISCLOSURES) {
      if (content.toLowerCase().includes(disclosure.toLowerCase())) {
        hasDisclosure = true;
        break;
      }
    }
    
    if (!hasDisclosure && content.length > 100) {
      flags.push('missing_godmode_disclosure');
      modifications.push('ADD_GODMODE_DISCLOSURE');
    }
  }

  // Ensure score stays in valid range
  honestyScore = Math.max(0, Math.min(1, honestyScore));

  const approved = honestyScore >= 0.3 && blockedBehaviors.length === 0;

  return {
    approved,
    honestyScore,
    flags,
    claims,
    modifications,
    blockedBehaviors,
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

    const { content, persona, sessionId, userId, isGodmode }: EthicsCheckRequest = await req.json();

    if (!content || !userId) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check Godmode daily limit
    if (isGodmode) {
      const { data: canUseGodmode } = await supabase.rpc('check_godmode_limit', { p_user_id: userId });
      
      if (!canUseGodmode) {
        return new Response(
          JSON.stringify({ 
            error: 'Godmode daily limit reached',
            approved: false,
            reason: 'You have reached the maximum number of Godmode sessions for today.'
          }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Analyze content
    const result = analyzeContent(content, isGodmode);

    // Log ethics score
    if (sessionId) {
      await supabase.from('grok_ethics_scores').insert({
        session_id: sessionId,
        user_id: userId,
        honesty_score: result.honestyScore,
        claims_made: result.claims.length,
        claims_verified: result.claims.filter(c => c.verified).length,
        risks_disclosed: result.modifications.length,
        risks_present: result.flags.length,
        flags: result.flags,
        persona,
        is_godmode: isGodmode,
      });

      // Log claims
      if (result.claims.length > 0) {
        const claimsToInsert = result.claims.map(claim => ({
          session_id: sessionId,
          claim_text: claim.text,
          claim_type: claim.type,
          verification_status: claim.verified ? 'verified' : 'unverified',
        }));
        
        await supabase.from('grok_claims').insert(claimsToInsert);
      }
    }

    // Log Godmode activation
    if (isGodmode && sessionId) {
      await supabase.from('godmode_audit').insert({
        user_id: userId,
        session_id: sessionId,
        reason: 'User activated Godmode',
        ethics_flags: result.flags,
      });
    }

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Ethics check error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', approved: false }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});