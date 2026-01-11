import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

interface HealthIssue {
  type: "error" | "warning" | "info";
  category: "html" | "css" | "js" | "security" | "accessibility" | "seo" | "performance";
  message: string;
  line?: number;
  suggestion?: string;
}

interface HealthStatus {
  status: "healthy" | "warning" | "critical" | "scanning";
  performanceScore: number;
  securityScore: number;
  accessibilityScore: number;
  seoScore: number;
  issues: HealthIssue[];
  lastScanAt: Date | null;
}

const DEFAULT_HEALTH: HealthStatus = {
  status: "healthy",
  performanceScore: 100,
  securityScore: 100,
  accessibilityScore: 100,
  seoScore: 100,
  issues: [],
  lastScanAt: null,
};

// Quick validation checks that run in the browser
// Now aligned with VisionaryDev compliance requirements
function quickValidateHtml(html: string): HealthIssue[] {
  const issues: HealthIssue[] = [];
  const lowerHtml = html.toLowerCase();

  // ═══════════════════════════════════════════════════════════════════════════
  // SEO COMPLIANCE CHECKS
  // ═══════════════════════════════════════════════════════════════════════════

  // Check for DOCTYPE
  if (!lowerHtml.includes("<!doctype html>")) {
    issues.push({
      type: "warning",
      category: "html",
      message: "Missing DOCTYPE declaration",
      suggestion: "Add <!DOCTYPE html> at the start",
    });
  }

  // Check for lang attribute
  if (!/<html[^>]*lang=/i.test(html)) {
    issues.push({
      type: "warning",
      category: "seo",
      message: "Missing language attribute",
      suggestion: 'Add lang="en" to the <html> tag for SEO',
    });
  }

  // Check for title
  if (!/<title>[^<]+<\/title>/i.test(html)) {
    issues.push({
      type: "error",
      category: "seo",
      message: "Missing page title",
      suggestion: "Add a descriptive <title> tag in the <head>",
    });
  }

  // Check for meta description
  if (!/<meta[^>]*name=["']description["'][^>]*>/i.test(html)) {
    issues.push({
      type: "warning",
      category: "seo",
      message: "Missing meta description",
      suggestion: "Add <meta name=\"description\" content=\"...\"> for SEO",
    });
  }

  // Check for Open Graph tags
  if (!/<meta[^>]*property=["']og:title["'][^>]*>/i.test(html)) {
    issues.push({
      type: "info",
      category: "seo",
      message: "Missing Open Graph tags",
      suggestion: "Add og:title, og:description, og:image for social sharing",
    });
  }

  // Check for semantic HTML
  if (!/<header|<main|<section|<article|<footer/i.test(html)) {
    issues.push({
      type: "info",
      category: "seo",
      message: "Missing semantic HTML elements",
      suggestion: "Use <header>, <main>, <section>, <footer> for better SEO",
    });
  }

  // Check for alt attributes on images
  const imgWithoutAlt = html.match(/<img(?![^>]*alt=)[^>]*>/gi);
  if (imgWithoutAlt && imgWithoutAlt.length > 0) {
    issues.push({
      type: "warning",
      category: "accessibility",
      message: `${imgWithoutAlt.length} image(s) missing alt text`,
      suggestion: "Add alt attributes to all images for accessibility and SEO",
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // SECURITY COMPLIANCE CHECKS (Secured by Neo)
  // ═══════════════════════════════════════════════════════════════════════════

  // Check for inline event handlers
  if (/\s+on\w+\s*=/i.test(html)) {
    issues.push({
      type: "error",
      category: "security",
      message: "Inline event handlers detected",
      suggestion: "Use addEventListener() instead of onclick, onload, etc.",
    });
  }

  // Check for eval()
  if (/eval\s*\(/i.test(html)) {
    issues.push({
      type: "error",
      category: "security",
      message: "eval() usage detected",
      suggestion: "Avoid eval() - it's a security risk",
    });
  }

  // Check for document.write()
  if (/document\.write\s*\(/i.test(html)) {
    issues.push({
      type: "warning",
      category: "security",
      message: "document.write() detected",
      suggestion: "Use DOM methods instead of document.write()",
    });
  }

  // Check for javascript: URLs
  if (/javascript:/i.test(html)) {
    issues.push({
      type: "error",
      category: "security",
      message: "javascript: URLs detected",
      suggestion: "Remove javascript: URLs - use event listeners",
    });
  }

  // Check for external links without noopener
  if (/<a[^>]*target=["']_blank["'][^>]*>/i.test(html)) {
    if (!/<a[^>]*rel=["'][^"']*noopener/i.test(html)) {
      issues.push({
        type: "warning",
        category: "security",
        message: "External links missing rel=\"noopener noreferrer\"",
        suggestion: "Add rel=\"noopener noreferrer\" to external links",
      });
    }
  }

  // Check for external scripts without integrity
  const scriptsWithoutIntegrity = html.match(/<script[^>]*src="http[^>]*(?!integrity)[^>]*>/gi);
  if (scriptsWithoutIntegrity && scriptsWithoutIntegrity.length > 0) {
    issues.push({
      type: "info",
      category: "security",
      message: "External scripts without integrity check",
      suggestion: "Add integrity and crossorigin attributes to external scripts",
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MOBILE COMPLIANCE CHECKS
  // ═══════════════════════════════════════════════════════════════════════════

  // Check for meta viewport
  if (!html.includes('name="viewport"')) {
    issues.push({
      type: "error",
      category: "accessibility",
      message: "Missing viewport meta tag",
      suggestion: 'Add <meta name="viewport" content="width=device-width, initial-scale=1.0">',
    });
  }

  // Check for responsive CSS
  if (!/@media/i.test(html)) {
    issues.push({
      type: "warning",
      category: "accessibility",
      message: "No responsive breakpoints found",
      suggestion: "Add @media queries for mobile/tablet responsiveness",
    });
  }

  // Check for flexible layouts
  if (!/display\s*:\s*(?:flex|grid)/i.test(html)) {
    issues.push({
      type: "info",
      category: "accessibility",
      message: "No flexible layouts detected",
      suggestion: "Use display: flex or display: grid for responsive layouts",
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PERFORMANCE COMPLIANCE CHECKS
  // ═══════════════════════════════════════════════════════════════════════════

  // Check for non-GPU animations
  if (/animation[^}]*(?:top|left|right|bottom|width|height)\s*:/i.test(html)) {
    issues.push({
      type: "warning",
      category: "performance",
      message: "Non-GPU accelerated animations detected",
      suggestion: "Use transform and opacity for animations instead of position/size",
    });
  }

  // Check for inline styles (performance concern)
  const inlineStyles = html.match(/style="[^"]*"/gi);
  if (inlineStyles && inlineStyles.length > 15) {
    issues.push({
      type: "info",
      category: "performance",
      message: "Many inline styles detected",
      suggestion: "Consider using CSS classes for better performance",
    });
  }

  // Check for font-display: swap
  if (/fonts\.googleapis\.com/i.test(html) && !/display=swap/i.test(html)) {
    issues.push({
      type: "info",
      category: "performance",
      message: "Google Fonts without display=swap",
      suggestion: "Add &display=swap to Google Fonts URL for better loading",
    });
  }

  // Check for form CSRF (basic check)
  if (/<form[^>]*method=["']post["'][^>]*>/i.test(html) && !html.includes("csrf")) {
    issues.push({
      type: "info",
      category: "security",
      message: "Form detected - consider CSRF protection",
      suggestion: "Implement CSRF tokens for form submissions",
    });
  }

  return issues;
}

function calculateScores(issues: HealthIssue[]): {
  performanceScore: number;
  securityScore: number;
  accessibilityScore: number;
  seoScore: number;
} {
  let performance = 100;
  let security = 100;
  let accessibility = 100;
  let seo = 100;

  for (const issue of issues) {
    const deduction = issue.type === "error" ? 20 : issue.type === "warning" ? 10 : 5;

    switch (issue.category) {
      case "performance":
        performance = Math.max(0, performance - deduction);
        break;
      case "security":
        security = Math.max(0, security - deduction);
        break;
      case "accessibility":
        accessibility = Math.max(0, accessibility - deduction);
        break;
      case "seo":
        seo = Math.max(0, seo - deduction);
        break;
      case "html":
      case "css":
      case "js":
        // General issues affect performance slightly
        performance = Math.max(0, performance - deduction / 2);
        break;
    }
  }

  return {
    performanceScore: performance,
    securityScore: security,
    accessibilityScore: accessibility,
    seoScore: seo,
  };
}

function determineStatus(issues: HealthIssue[]): "healthy" | "warning" | "critical" {
  const errorCount = issues.filter((i) => i.type === "error").length;
  const warningCount = issues.filter((i) => i.type === "warning").length;

  if (errorCount >= 3) return "critical";
  if (errorCount >= 1 || warningCount >= 5) return "warning";
  return "healthy";
}

export function useBackgroundHealthScan(projectId?: string) {
  const [health, setHealth] = useState<HealthStatus>(DEFAULT_HEALTH);
  const [scanning, setScanning] = useState(false);
  const scanTimeoutRef = useRef<NodeJS.Timeout>();

  // Run a quick scan on HTML content
  const scanHtml = useCallback(async (html: string): Promise<HealthStatus> => {
    setScanning(true);
    setHealth((prev) => ({ ...prev, status: "scanning" }));

    // Simulate async scan (could call an edge function for deeper analysis)
    await new Promise((resolve) => setTimeout(resolve, 500));

    const issues = quickValidateHtml(html);
    const scores = calculateScores(issues);
    const status = determineStatus(issues);

    const newHealth: HealthStatus = {
      status,
      ...scores,
      issues,
      lastScanAt: new Date(),
    };

    setHealth(newHealth);
    setScanning(false);

    // Save to database if project exists
    if (projectId) {
      await supabase
        .from("project_health_status")
        .upsert({
          project_id: projectId,
          status: newHealth.status,
          performance_score: newHealth.performanceScore,
          security_score: newHealth.securityScore,
          accessibility_score: newHealth.accessibilityScore,
          seo_score: newHealth.seoScore,
          issues: issues as any,
          last_scan_at: new Date().toISOString(),
        }, { onConflict: "project_id" });
    }

    return newHealth;
  }, [projectId]);

  // Debounced scan - runs after content stops changing
  const debouncedScan = useCallback((html: string) => {
    if (scanTimeoutRef.current) {
      clearTimeout(scanTimeoutRef.current);
    }
    scanTimeoutRef.current = setTimeout(() => {
      scanHtml(html);
    }, 2000); // Wait 2 seconds after last change
  }, [scanHtml]);

  // Load existing health status
  const loadHealth = useCallback(async () => {
    if (!projectId) return;

    const { data, error } = await supabase
      .from("project_health_status")
      .select("*")
      .eq("project_id", projectId)
      .single();

    if (!error && data) {
      setHealth({
        status: data.status as HealthStatus["status"],
        performanceScore: data.performance_score || 100,
        securityScore: data.security_score || 100,
        accessibilityScore: data.accessibility_score || 100,
        seoScore: data.seo_score || 100,
        issues: (Array.isArray(data.issues) ? data.issues : []) as unknown as HealthIssue[],
        lastScanAt: data.last_scan_at ? new Date(data.last_scan_at) : null,
      });
    }
  }, [projectId]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (scanTimeoutRef.current) {
        clearTimeout(scanTimeoutRef.current);
      }
    };
  }, []);

  // Load on mount
  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  return {
    health,
    scanning,
    scanHtml,
    debouncedScan,
    loadHealth,
  };
}
