import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  blocked_until?: string;
  reset_at?: string;
  reason?: string;
}

export interface RateLimitConfig {
  free: { requests_per_minute: number; ai_requests_per_hour: number };
  starter: { requests_per_minute: number; ai_requests_per_hour: number };
  pro: { requests_per_minute: number; ai_requests_per_hour: number };
  enterprise: { requests_per_minute: number; ai_requests_per_hour: number };
}

// Issue 4 Fix: Increased free tier limits for better UX
const DEFAULT_LIMITS: RateLimitConfig = {
  free: { requests_per_minute: 15, ai_requests_per_hour: 50 },      // Was 10/20
  starter: { requests_per_minute: 30, ai_requests_per_hour: 150 },  // Was 30/100
  pro: { requests_per_minute: 60, ai_requests_per_hour: 500 },
  enterprise: { requests_per_minute: 120, ai_requests_per_hour: 2000 },
};

export async function checkRateLimit(
  identifier: string,
  endpoint: string,
  tier: 'free' | 'starter' | 'pro' | 'enterprise' = 'free',
  isAiRequest: boolean = false
): Promise<RateLimitResult> {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  const limits = DEFAULT_LIMITS[tier];
  const maxRequests = isAiRequest 
    ? Math.floor(limits.ai_requests_per_hour / 60) // Per minute equivalent
    : limits.requests_per_minute;

  const { data, error } = await supabase.rpc('check_rate_limit', {
    p_identifier: identifier,
    p_endpoint: endpoint,
    p_max_requests: maxRequests,
    p_window_seconds: 60
  });

  if (error) {
    console.error('Rate limit check error:', error);
    // Fail open - allow request if rate limiter fails
    return { allowed: true, remaining: -1 };
  }

  return data as RateLimitResult;
}

export async function getUserTier(userId: string): Promise<'free' | 'starter' | 'pro' | 'enterprise'> {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  const { data } = await supabase
    .from('profiles')
    .select('subscription_tier')
    .eq('user_id', userId)
    .single();

  return (data?.subscription_tier as any) || 'free';
}

export function getClientIP(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() 
    || req.headers.get('x-real-ip') 
    || 'unknown';
}

export function rateLimitResponse(result: RateLimitResult): Response {
  return new Response(
    JSON.stringify({
      error: 'Rate limit exceeded',
      message: 'Too many requests. Please try again later.',
      blocked_until: result.blocked_until,
      retry_after: result.blocked_until 
        ? Math.ceil((new Date(result.blocked_until).getTime() - Date.now()) / 1000)
        : 300
    }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': result.blocked_until 
          ? Math.ceil((new Date(result.blocked_until).getTime() - Date.now()) / 1000).toString()
          : '300',
        'X-RateLimit-Remaining': '0',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      }
    }
  );
}
