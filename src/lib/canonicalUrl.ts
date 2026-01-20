/**
 * Canonical URL utilities
 * 
 * Single source of truth for the application's canonical domain.
 * Use this instead of hardcoding URLs throughout the codebase.
 */

// The canonical domain for the application
export const CANONICAL_DOMAIN = "visionarydev.pro";
export const CANONICAL_URL = `https://${CANONICAL_DOMAIN}`;

/**
 * Get the canonical app origin URL.
 * In the browser, this returns the current origin (which should already be canonical).
 * In SSR/edge functions, this returns the configured canonical URL.
 */
export function getCanonicalOrigin(): string {
  if (typeof window !== "undefined") {
    // In browser - use current origin (should be visionarydev.pro in production)
    return window.location.origin;
  }
  // In SSR or edge function context
  return CANONICAL_URL;
}

/**
 * Get the canonical app URL for a specific path.
 */
export function getCanonicalUrl(path: string = ""): string {
  const origin = getCanonicalOrigin();
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${cleanPath}`;
}

/**
 * Get the published site URL.
 * For external links that should always point to the canonical domain.
 */
export function getPublishedUrl(): string {
  return CANONICAL_URL;
}

/**
 * Check if a URL is from the canonical domain.
 */
export function isCanonicalDomain(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname === CANONICAL_DOMAIN || 
           parsed.hostname.endsWith(`.${CANONICAL_DOMAIN}`);
  } catch {
    return false;
  }
}
