import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

export default function PublishedProject() {
  const { projectId } = useParams<{ projectId: string }>();
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
          .select("html_content, css_content, js_content, title, is_published")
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

        // Build full HTML
        const fullHtml = buildFullHtml(
          data.html_content || "",
          data.css_content || "",
          data.js_content || "",
          data.title
        );

        setHtmlContent(fullHtml);
      } catch (err) {
        setError("Failed to load project");
      } finally {
        setLoading(false);
      }
    }

    loadProject();
  }, [projectId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-center p-4">
        <h1 className="text-2xl font-bold text-foreground mb-2">404</h1>
        <p className="text-muted-foreground">{error}</p>
      </div>
    );
  }

  return (
    <iframe
      srcDoc={htmlContent || ""}
      className="w-full h-screen border-0"
      title="Published Project"
      sandbox="allow-scripts allow-forms allow-modals allow-popups allow-same-origin"
    />
  );
}

function buildFullHtml(html: string, css: string, js: string, title: string): string {
  if (html.toLowerCase().includes("<!doctype") || html.toLowerCase().includes("<html")) {
    if (css && !html.includes(css)) {
      html = html.replace("</head>", `<style>${css}</style></head>`);
    }
    if (js && !html.includes(js)) {
      html = html.replace("</body>", `<script>${js}</script></body>`);
    }
    return html;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title || "Published Project"}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; }
    ${css}
  </style>
</head>
<body>
  ${html}
  ${js ? `<script>${js}</script>` : ""}
</body>
</html>`;
}
