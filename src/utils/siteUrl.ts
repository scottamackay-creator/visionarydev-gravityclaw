/**
 * Utility functions for generating consistent site URLs
 */

const SUBDOMAIN_BASE_DOMAIN = import.meta.env.VITE_SUBDOMAIN_BASE_DOMAIN || 'visionarydev.pro';

/**
 * Get the public URL for a published site
 * @param siteName - The site's unique subdomain name
 * @returns The full subdomain URL
 */
export function getPublicSiteUrl(siteName: string): string {
  return `https://${siteName}.${SUBDOMAIN_BASE_DOMAIN}`;
}

/**
 * Generate a valid site name from a project title
 * Site names must be valid DNS labels (lowercase alphanumeric with hyphens)
 * @param title - The project title to convert
 * @returns A valid site name
 */
export function generateSiteName(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')  // Replace non-alphanumeric with hyphens
    .replace(/^-|-$/g, '')        // Remove leading/trailing hyphens
    .substring(0, 63);            // DNS label max length
}

/**
 * Validate if a site name is valid
 * @param name - The site name to validate
 * @returns True if valid, false otherwise
 */
export function isValidSiteName(name: string): boolean {
  if (!name || name.length === 0 || name.length > 63) {
    return false;
  }
  
  // Must be lowercase alphanumeric with hyphens, not starting/ending with hyphen
  const pattern = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;
  return pattern.test(name);
}

/**
 * Get the base domain for subdomains
 */
export function getSubdomainBaseDomain(): string {
  return SUBDOMAIN_BASE_DOMAIN;
}
