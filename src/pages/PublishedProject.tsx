import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, AlertCircle, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildSafeHtml } from "@/utils/jsSanitizer";
import { generateBadgeHtml } from "@/components/preview/PoweredByBadge";

export default function PublishedProject() {
  const { projectId } = useParams<{ projectId: string }>();
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [projectTitle, setProjectTitle] = useState<string>("Published Project");
  const [storageUrl, setStorageUrl] = useState<string | null>(null);
  const [securityWarning, setSecurityWarning] = useState<string | null>(null);

  useEffect(() => {
    async function loadProject() {
      if (!projectId) {
        setError("Project not found");
        setLoading(false);
        return;
      }

      try {
        // Fetch project with branding info
        const { data, error: fetchError } = await supabase
          .from("projects")
          .select("html_content, css_content, js_content, title, is_published, published_url, user_id, site_name, hide_branding")
          .eq("id", projectId)
          .single();

        if (fetchError) {
          setError("Project not found");
          setLoading(false);
          return;
        }

        if (!data.is_published) {
          setError("This project is not published");
          setLoading(false);
          return;
        }

        setProjectTitle(data.title || "Published Project");

        // Check if user can hide branding (Pro/Enterprise tier)
        let canHideBranding = false;
        if (data.user_id) {
          const { data: profileData } = await supabase
            .from("profiles")
            .select("subscription_tier")
            .eq("user_id", data.user_id)
            .single();
          
          if (profileData) {
            canHideBranding = profileData.subscription_tier === "pro" || 
                             profileData.subscription_tier === "enterprise";
          }
        }

        const showBranding = !(canHideBranding && data.hide_branding);
        const siteName = data.site_name || data.title || "Your Site";

        // If there's a storage URL, use it directly via iframe src
        // Storage files are pre-sanitized during publish
        if (data.published_url) {
          setStorageUrl(data.published_url);
          setLoading(false);
          return;
        }

        // Fallback: Build HTML from database content with sanitization
        const { html: fullHtml, sanitizeResult } = buildSafeHtml(
          data.html_content || "",
          data.css_content || "",
          data.js_content || "",
          data.title,
          { allowExternalImages: true }
        );

        // Show warning if code was blocked or had security findings
        if (sanitizeResult.blocked) {
          setSecurityWarning(sanitizeResult.message || "Some code was blocked for security reasons");
        } else if (sanitizeResult.findings.length > 0) {
          const highFindings = sanitizeResult.findings.filter(f => f.severity === 'high');
          if (highFindings.length > 0) {
            setSecurityWarning(`Security: ${highFindings.length} pattern(s) were sanitized`);
          }
        }

        // Inject the branding badge
        const badgeHtml = generateBadgeHtml(siteName, !showBranding);
        const htmlWithBadge = fullHtml.replace('</body>', `${badgeHtml}</body>`);

        setHtmlContent(htmlWithBadge);
      } catch (err) {
        console.error("Failed to load project:", err);
        setError("Failed to load project");
      } finally {
        setLoading(false);
      }
    }

    loadProject();
  }, [projectId]);

  // Update document title
  useEffect(() => {
    document.title = projectTitle;
  }, [projectTitle]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background via-background to-muted">
        <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground animate-pulse">Loading project...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background via-background to-muted text-center p-4">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8 text-destructive" />
        </div>
        <h1 className="text-3xl font-bold text-foreground mb-2">404</h1>
        <p className="text-muted-foreground mb-6 max-w-md">{error}</p>
        <Button asChild variant="outline">
          <a href="/">Go Home</a>
        </Button>
      </div>
    );
  }

  // If we have a storage URL, use it directly
  if (storageUrl) {
    return (
      <>
        {securityWarning && (
          <div className="fixed top-0 left-0 right-0 z-50 bg-yellow-500/10 border-b border-yellow-500/20 px-4 py-2 flex items-center justify-center gap-2 text-sm text-yellow-600">
            <ShieldAlert className="w-4 h-4" />
            {securityWarning}
          </div>
        )}
        <iframe
          src={storageUrl}
          className={`w-full h-screen border-0 ${securityWarning ? 'pt-10' : ''}`}
          title={projectTitle}
          sandbox="allow-scripts allow-forms allow-modals allow-popups"
        />
      </>
    );
  }

  // Otherwise use srcDoc with built HTML
  return (
    <>
      {securityWarning && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-yellow-500/10 border-b border-yellow-500/20 px-4 py-2 flex items-center justify-center gap-2 text-sm text-yellow-600">
          <ShieldAlert className="w-4 h-4" />
          {securityWarning}
        </div>
      )}
      <iframe
        srcDoc={htmlContent || ""}
        className={`w-full h-screen border-0 ${securityWarning ? 'pt-10' : ''}`}
        title={projectTitle}
        sandbox="allow-scripts allow-forms allow-modals allow-popups"
      />
    </>
  );
}
