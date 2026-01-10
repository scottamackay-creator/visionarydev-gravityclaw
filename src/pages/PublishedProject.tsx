import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, AlertCircle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PublishedProject() {
  const { projectId } = useParams<{ projectId: string }>();
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [projectTitle, setProjectTitle] = useState<string>("Published Project");
  const [storageUrl, setStorageUrl] = useState<string | null>(null);

  useEffect(() => {
    async function loadProject() {
      if (!projectId) {
        setError("Project not found");
        setLoading(false);
        return;
      }

      try {
        const { data, error: fetchError } = await supabase
          .from("projects")
          .select("html_content, css_content, js_content, title, is_published, published_url, user_id")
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

        // If there's a storage URL, use it directly via iframe src
        if (data.published_url) {
          setStorageUrl(data.published_url);
          setLoading(false);
          return;
        }

        // Fallback: Build HTML from database content
        const fullHtml = buildFullHtml(
          data.html_content || "",
          data.css_content || "",
          data.js_content || "",
          data.title
        );

        setHtmlContent(fullHtml);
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
      <iframe
        src={storageUrl}
        className="w-full h-screen border-0"
        title={projectTitle}
        sandbox="allow-scripts allow-forms allow-modals allow-popups allow-same-origin"
      />
    );
  }

  // Otherwise use srcDoc with built HTML
  return (
    <iframe
      srcDoc={htmlContent || ""}
      className="w-full h-screen border-0"
      title={projectTitle}
      sandbox="allow-scripts allow-forms allow-modals allow-popups allow-same-origin"
    />
  );
}

function buildFullHtml(html: string, css: string, js: string, title: string): string {
  // If HTML already has doctype, enhance it
  if (html.toLowerCase().includes("<!doctype") || html.toLowerCase().includes("<html")) {
    let enhanced = html;
    
    // Inject CSS if not already present
    if (css && !enhanced.includes(css)) {
      if (enhanced.includes("</head>")) {
        enhanced = enhanced.replace("</head>", `<style>${css}</style></head>`);
      } else if (enhanced.includes("<body")) {
        enhanced = enhanced.replace("<body", `<style>${css}</style><body`);
      }
    }
    
    // Inject JS if not already present
    if (js && !enhanced.includes(js)) {
      if (enhanced.includes("</body>")) {
        enhanced = enhanced.replace("</body>", `<script>${js}</script></body>`);
      } else {
        enhanced += `<script>${js}</script>`;
      }
    }
    
    return enhanced;
  }

  // Build complete HTML document
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title || "Published Project")}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    ${css}
  </style>
</head>
<body>
  ${html}
  ${js ? `<script>${js}</script>` : ""}
</body>
</html>`;
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
