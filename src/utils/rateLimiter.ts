/**
 * Client-side rate limiter for form submissions
 * This provides a first line of defense against rapid submissions.
 * Server-side rate limiting via edge functions is still enforced.
 */

interface RateLimitEntry {
  attempts: number;
  firstAttempt: number;
  lastAttempt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
  blockDurationMs?: number;
}

const DEFAULT_CONFIG: RateLimitConfig = {
  maxAttempts: 5,
  windowMs: 60000, // 1 minute
  blockDurationMs: 300000, // 5 minutes block after exceeding
};

/**
 * Check if an action should be rate limited
 * @param key Unique identifier for the action (e.g., 'login', 'password-reset')
 * @param config Rate limit configuration
 * @returns Object with allowed status and remaining attempts
 */
export function checkRateLimit(
  key: string,
  config: Partial<RateLimitConfig> = {}
): { allowed: boolean; remainingAttempts: number; retryAfterMs?: number } {
  const { maxAttempts, windowMs, blockDurationMs } = { ...DEFAULT_CONFIG, ...config };
  const now = Date.now();
  
  const entry = rateLimitStore.get(key);
  
  if (!entry) {
    // First attempt
    rateLimitStore.set(key, {
      attempts: 1,
      firstAttempt: now,
      lastAttempt: now,
    });
    return { allowed: true, remainingAttempts: maxAttempts - 1 };
  }
  
  const windowExpired = now - entry.firstAttempt > windowMs;
  const blockExpired = blockDurationMs && now - entry.lastAttempt > blockDurationMs;
  
  // Reset if window expired or block expired
  if (windowExpired || (entry.attempts >= maxAttempts && blockExpired)) {
    rateLimitStore.set(key, {
      attempts: 1,
      firstAttempt: now,
      lastAttempt: now,
    });
    return { allowed: true, remainingAttempts: maxAttempts - 1 };
  }
  
  // Check if blocked
  if (entry.attempts >= maxAttempts) {
    const retryAfterMs = blockDurationMs 
      ? blockDurationMs - (now - entry.lastAttempt)
      : windowMs - (now - entry.firstAttempt);
    return { 
      allowed: false, 
      remainingAttempts: 0,
      retryAfterMs: Math.max(0, retryAfterMs),
    };
  }
  
  // Increment attempts
  entry.attempts += 1;
  entry.lastAttempt = now;
  rateLimitStore.set(key, entry);
  
  return { 
    allowed: true, 
    remainingAttempts: maxAttempts - entry.attempts,
  };
}

/**
 * Reset rate limit for a specific key (e.g., after successful login)
 */
export function resetRateLimit(key: string): void {
  rateLimitStore.delete(key);
}

/**
 * Get formatted time string for retry message
 */
export function formatRetryTime(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  if (seconds < 60) return `${seconds} seconds`;
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minute${minutes > 1 ? 's' : ''}`;
}
