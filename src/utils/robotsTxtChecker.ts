/**
 * Robots.txt Checker Utility
 * Checks if scraping is allowed for a given URL based on robots.txt rules
 */

export interface RobotsTxtResult {
  allowed: boolean;
  reason: string;
  robotsTxtUrl?: string;
  crawlDelay?: number;
}

interface RobotsTxtRules {
  userAgent: string;
  disallow: string[];
  allow: string[];
  crawlDelay?: number;
}

/**
 * Parses robots.txt content into structured rules
 */
function parseRobotsTxt(content: string): RobotsTxtRules[] {
  const rules: RobotsTxtRules[] = [];
  let currentRule: RobotsTxtRules | null = null;

  const lines = content.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    
    // Skip comments and empty lines
    if (trimmed.startsWith('#') || trimmed === '') continue;

    const colonIndex = trimmed.indexOf(':');
    if (colonIndex === -1) continue;

    const directive = trimmed.substring(0, colonIndex).trim().toLowerCase();
    const value = trimmed.substring(colonIndex + 1).trim();

    if (directive === 'user-agent') {
      if (currentRule) {
        rules.push(currentRule);
      }
      currentRule = {
        userAgent: value.toLowerCase(),
        disallow: [],
        allow: [],
      };
    } else if (currentRule) {
      if (directive === 'disallow') {
        currentRule.disallow.push(value);
      } else if (directive === 'allow') {
        currentRule.allow.push(value);
      } else if (directive === 'crawl-delay') {
        currentRule.crawlDelay = parseInt(value, 10);
      }
    }
  }

  if (currentRule) {
    rules.push(currentRule);
  }

  return rules;
}

/**
 * Checks if a path matches a robots.txt pattern
 */
function pathMatches(path: string, pattern: string): boolean {
  if (!pattern || pattern === '') return false;
  
  // Convert robots.txt pattern to regex
  let regexPattern = pattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&') // Escape special chars except *
    .replace(/\*/g, '.*'); // * matches any sequence

  // If pattern ends with $, match exact end
  if (regexPattern.endsWith('$')) {
    regexPattern = '^' + regexPattern;
  } else {
    regexPattern = '^' + regexPattern;
  }

  try {
    const regex = new RegExp(regexPattern);
    return regex.test(path);
  } catch {
    return pattern === path || path.startsWith(pattern);
  }
}

/**
 * Determines if scraping is allowed based on parsed rules
 */
function isAllowed(rules: RobotsTxtRules[], path: string, userAgent: string = '*'): { allowed: boolean; crawlDelay?: number } {
  // Find rules for our user agent or wildcard
  const applicableRules = rules.filter(r => 
    r.userAgent === '*' || 
    r.userAgent === userAgent.toLowerCase() ||
    userAgent.toLowerCase().includes(r.userAgent)
  );

  if (applicableRules.length === 0) {
    return { allowed: true }; // No rules means allowed
  }

  // Check specific user-agent rules first, then wildcard
  const specificRules = applicableRules.filter(r => r.userAgent !== '*');
  const wildcardRules = applicableRules.filter(r => r.userAgent === '*');
  
  const rulesToCheck = specificRules.length > 0 ? specificRules : wildcardRules;

  for (const rule of rulesToCheck) {
    // Check allow patterns first (they take precedence)
    for (const allowPattern of rule.allow) {
      if (pathMatches(path, allowPattern)) {
        return { allowed: true, crawlDelay: rule.crawlDelay };
      }
    }

    // Check disallow patterns
    for (const disallowPattern of rule.disallow) {
      if (pathMatches(path, disallowPattern)) {
        return { allowed: false, crawlDelay: rule.crawlDelay };
      }
    }
  }

  // Default to allowed if no patterns match
  return { allowed: true, crawlDelay: rulesToCheck[0]?.crawlDelay };
}

/**
 * Fetches and checks robots.txt for a given URL
 * @param targetUrl The URL to check
 * @param userAgent Optional user agent to check against (default: *)
 * @returns Result indicating if scraping is allowed
 */
export async function checkRobotsTxt(
  targetUrl: string,
  userAgent: string = 'VisionaryDevBot'
): Promise<RobotsTxtResult> {
  try {
    const url = new URL(targetUrl);
    const robotsTxtUrl = `${url.protocol}//${url.host}/robots.txt`;

    // Fetch robots.txt with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(robotsTxtUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': userAgent,
      },
    });

    clearTimeout(timeoutId);

    // If robots.txt doesn't exist (404), scraping is allowed
    if (response.status === 404) {
      return {
        allowed: true,
        reason: 'No robots.txt found - scraping allowed by default',
        robotsTxtUrl,
      };
    }

    if (!response.ok) {
      return {
        allowed: true,
        reason: `Could not fetch robots.txt (${response.status}) - assuming allowed`,
        robotsTxtUrl,
      };
    }

    const content = await response.text();
    const rules = parseRobotsTxt(content);
    const path = url.pathname + url.search;
    const result = isAllowed(rules, path, userAgent);

    if (result.allowed) {
      return {
        allowed: true,
        reason: 'Scraping allowed by robots.txt',
        robotsTxtUrl,
        crawlDelay: result.crawlDelay,
      };
    } else {
      return {
        allowed: false,
        reason: `Path "${path}" is disallowed by robots.txt`,
        robotsTxtUrl,
        crawlDelay: result.crawlDelay,
      };
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return {
        allowed: true,
        reason: 'robots.txt check timed out - assuming allowed',
      };
    }

    // On network errors or invalid URLs, we allow but warn
    return {
      allowed: true,
      reason: `Could not check robots.txt: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Extracts the domain from a URL for rate limiting purposes
 */
export function extractDomain(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/**
 * Validates that a URL is safe to scrape (not internal, not localhost, etc.)
 */
export function isValidScrapingTarget(url: string): { valid: boolean; reason?: string } {
  try {
    const parsed = new URL(url);

    // Block localhost and internal addresses
    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('10.') ||
      hostname.startsWith('172.') ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal')
    ) {
      return { valid: false, reason: 'Cannot scrape internal or localhost addresses' };
    }

    // Only allow http/https
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false, reason: 'Only HTTP and HTTPS URLs are allowed' };
    }

    return { valid: true };
  } catch {
    return { valid: false, reason: 'Invalid URL format' };
  }
}
