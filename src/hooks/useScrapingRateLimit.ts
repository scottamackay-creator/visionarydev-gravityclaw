import { useCallback, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { checkRobotsTxt, extractDomain, isValidScrapingTarget, RobotsTxtResult } from "@/utils/robotsTxtChecker";

export interface ScrapingPermission {
  allowed: boolean;
  reason: string;
  robotsTxt?: RobotsTxtResult;
  rateLimit?: {
    domainRemaining: number;
    dailyRemaining: number;
  };
}

export function useScrapingRateLimit() {
  const { toast } = useToast();
  const [isChecking, setIsChecking] = useState(false);

  /**
   * Checks if scraping is allowed for a URL
   * Validates: URL safety, robots.txt, and rate limits
   */
  const checkScrapingPermission = useCallback(
    async (url: string): Promise<ScrapingPermission> => {
      setIsChecking(true);

      try {
        // Step 1: Validate URL is safe to scrape
        const urlValidation = isValidScrapingTarget(url);
        if (!urlValidation.valid) {
          return {
            allowed: false,
            reason: urlValidation.reason || "Invalid URL",
          };
        }

        // Step 2: Check robots.txt
        const robotsResult = await checkRobotsTxt(url);
        if (!robotsResult.allowed) {
          return {
            allowed: false,
            reason: robotsResult.reason,
            robotsTxt: robotsResult,
          };
        }

        // Step 3: Check rate limits
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          return {
            allowed: false,
            reason: "Authentication required for scraping features",
          };
        }

        const domain = extractDomain(url);
        
        const { data: rateLimitResult, error } = await supabase.rpc(
          "check_scraping_rate_limit",
          {
            p_user_id: user.id,
            p_domain: domain,
            p_max_per_hour: 10,
            p_max_per_day: 50,
          }
        );

        if (error) {
          console.error("Rate limit check error:", error);
          // Fail open for rate limit errors, but log them
          return {
            allowed: true,
            reason: "Rate limit check unavailable, proceeding with caution",
            robotsTxt: robotsResult,
          };
        }

        const rateLimit = rateLimitResult as {
          allowed: boolean;
          reason?: string;
          domain_remaining?: number;
          daily_remaining?: number;
          reset_at?: string;
        };

        if (!rateLimit.allowed) {
          const resetTime = rateLimit.reset_at
            ? new Date(rateLimit.reset_at).toLocaleTimeString()
            : "later";

          return {
            allowed: false,
            reason:
              rateLimit.reason === "hourly_domain_limit"
                ? `You've reached the hourly limit for ${domain}. Try again after ${resetTime}.`
                : `You've reached your daily scraping limit. Try again after ${resetTime}.`,
            robotsTxt: robotsResult,
          };
        }

        return {
          allowed: true,
          reason: "Scraping allowed",
          robotsTxt: robotsResult,
          rateLimit: {
            domainRemaining: rateLimit.domain_remaining ?? 0,
            dailyRemaining: rateLimit.daily_remaining ?? 0,
          },
        };
      } catch (error) {
        console.error("Scraping permission check error:", error);
        return {
          allowed: false,
          reason: error instanceof Error ? error.message : "Permission check failed",
        };
      } finally {
        setIsChecking(false);
      }
    },
    []
  );

  /**
   * Shows a toast with rate limit info
   */
  const showRateLimitWarning = useCallback(
    (permission: ScrapingPermission) => {
      if (!permission.allowed) {
        toast({
          title: "Scraping Not Allowed",
          description: permission.reason,
          variant: "destructive",
        });
        return;
      }

      const remaining = permission.rateLimit?.dailyRemaining ?? 0;
      if (remaining <= 5) {
        toast({
          title: "Rate Limit Warning",
          description: `You have ${remaining} scraping requests remaining today.`,
          variant: "default",
        });
      }
    },
    [toast]
  );

  return {
    checkScrapingPermission,
    showRateLimitWarning,
    isChecking,
  };
}
