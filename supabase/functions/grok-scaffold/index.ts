import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ScaffoldRequest {
  action: "scaffold" | "mvp" | "template";
  framework?: "react" | "nextjs" | "html";
  projectType?: string;
  idea?: string;
  templateSlug?: string;
  customizations?: Record<string, unknown>;
}

interface ProjectScaffold {
  framework: string;
  structure: Record<string, string>;
  dependencies?: string[];
  description: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    // deno-lint-ignore no-explicit-any
    const supabase: any = createClient(supabaseUrl, supabaseServiceKey);

    const body: ScaffoldRequest = await req.json();
    const { action } = body;

    switch (action) {
      case "scaffold":
        return await generateScaffold(supabase, body);
      
      case "mvp":
        return await generateMVP(supabase, body);
      
      case "template":
        return await getTemplate(supabase, body);
      
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Grok Scaffold error:", error);
    return new Response(
      JSON.stringify({ error: "Scaffold generation failed", details: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// deno-lint-ignore no-explicit-any
async function generateScaffold(
  _supabase: any,
  params: ScaffoldRequest
): Promise<Response> {
  const { framework = "react", projectType = "dashboard" } = params;

  // Use AI to generate project structure
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || "",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [{
        role: "system",
        content: `You are Grok, the supreme app builder. Generate a complete ${framework} project structure for a ${projectType}.
        
Output JSON with this exact structure:
{
  "framework": "${framework}",
  "description": "Brief description",
  "structure": {
    "src/App.tsx": "// Complete React component code",
    "src/components/Header.tsx": "// Header component",
    ... more files
  },
  "dependencies": ["list", "of", "npm packages"]
}

Make the code production-ready with proper TypeScript, Tailwind CSS, and modern best practices.`
      }, {
        role: "user",
        content: `Generate a ${framework} ${projectType} project scaffold with all necessary files.`
      }],
      max_tokens: 4000,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    throw new Error(`AI generation failed: ${response.status}`);
  }

  const data = await response.json();
  let scaffold: ProjectScaffold;

  try {
    scaffold = JSON.parse(data.choices?.[0]?.message?.content || "{}");
  } catch {
    scaffold = {
      framework,
      description: `${projectType} project scaffold`,
      structure: generateDefaultStructure(framework, projectType),
    };
  }

  return new Response(
    JSON.stringify({ success: true, scaffold }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function generateMVP(
  supabase: any,
  params: ScaffoldRequest
): Promise<Response> {
  const { idea = "simple web app" } = params;

  // Use AI to generate complete MVP
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || "",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [{
        role: "system",
        content: `You are Grok, the supreme app builder. Generate a COMPLETE MVP from a brief description.
        
The MVP should include:
- Full HTML with embedded CSS and JavaScript
- Modern, beautiful UI (glassmorphism, gradients, animations)
- All core functionality implemented
- Responsive design
- Dark mode by default

Output a single complete HTML file that works standalone.`
      }, {
        role: "user",
        content: `Build a complete MVP for: ${idea}

Include:
1. Beautiful, modern UI with animations
2. All core features working
3. Form validation if needed
4. Local storage for data persistence
5. Mobile responsive design`
      }],
      max_tokens: 8000,
    }),
  });

  if (!response.ok) {
    throw new Error(`AI generation failed: ${response.status}`);
  }

  const data = await response.json();
  const htmlContent = data.choices?.[0]?.message?.content || "";

  // Extract HTML from response (handle markdown code blocks)
  let cleanHtml = htmlContent;
  const htmlMatch = htmlContent.match(/```html\n?([\s\S]*?)\n?```/);
  if (htmlMatch) {
    cleanHtml = htmlMatch[1];
  }

  // Log MVP generation in learning signals
  await supabase.from("grok_learning_signals").insert({
    signal_type: "mvp_generation",
    pattern_category: "mvp",
    prompt_category: extractCategory(idea),
    prompt_complexity: "complex",
  });

  return new Response(
    JSON.stringify({ 
      success: true, 
      html: cleanHtml,
      idea,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function getTemplate(
  supabase: any,
  params: ScaffoldRequest
): Promise<Response> {
  const { templateSlug, customizations } = params;

  if (!templateSlug) {
    // Return list of templates
    const { data: templates } = await supabase
      .from("grok_templates")
      .select("id, name, slug, category, description, is_featured, usage_count")
      .eq("is_featured", true)
      .order("usage_count", { ascending: false })
      .limit(20);

    return new Response(
      JSON.stringify({ templates: templates || [] }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Get specific template
  const { data: template, error } = await supabase
    .from("grok_templates")
    .select("*")
    .eq("slug", templateSlug)
    .single();

  if (error || !template) {
    return new Response(
      JSON.stringify({ error: "Template not found" }),
      { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Increment usage count
  await supabase
    .from("grok_templates")
    .update({ usage_count: (template.usage_count || 0) + 1 })
    .eq("id", template.id);

  // Apply customizations if provided
  let finalHtml = template.html_template;
  const finalCss = template.css_template || "";
  const finalJs = template.js_template || "";

  if (customizations && Object.keys(customizations).length > 0) {
    // Use AI to apply customizations
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || "",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{
          role: "system",
          content: "You are Grok. Apply the following customizations to this HTML template. Return only the modified HTML."
        }, {
          role: "user",
          content: `Template HTML:\n${finalHtml}\n\nCustomizations:\n${JSON.stringify(customizations, null, 2)}`
        }],
        max_tokens: 8000,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      const customized = data.choices?.[0]?.message?.content || "";
      const htmlMatch = customized.match(/```html\n?([\s\S]*?)\n?```/);
      if (htmlMatch) {
        finalHtml = htmlMatch[1];
      } else if (customized.includes("<!DOCTYPE")) {
        finalHtml = customized;
      }
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      template: {
        ...template,
        html_template: finalHtml,
        css_template: finalCss,
        js_template: finalJs,
      },
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

function generateDefaultStructure(framework: string, projectType: string): Record<string, string> {
  if (framework === "react") {
    return {
      "src/App.tsx": `import React from 'react';
import Header from './components/Header';
import Main from './components/${projectType === 'dashboard' ? 'Dashboard' : 'Main'}';

export default function App() {
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <Header />
      <Main />
    </div>
  );
}`,
      "src/components/Header.tsx": `import React from 'react';

export default function Header() {
  return (
    <header className="p-4 border-b border-gray-800">
      <h1 className="text-2xl font-bold">My App</h1>
    </header>
  );
}`,
    };
  }

  return {
    "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${projectType}</title>
</head>
<body>
  <h1>Welcome</h1>
</body>
</html>`,
  };
}

function extractCategory(idea: string): string {
  const categories: Record<string, string[]> = {
    ecommerce: ["shop", "store", "cart", "product", "buy", "sell"],
    saas: ["saas", "dashboard", "analytics", "tool", "app"],
    portfolio: ["portfolio", "personal", "cv", "resume"],
    blog: ["blog", "article", "post", "news"],
    fitness: ["fitness", "gym", "workout", "health"],
    social: ["social", "community", "chat", "network"],
  };

  const lowerIdea = idea.toLowerCase();
  for (const [category, keywords] of Object.entries(categories)) {
    if (keywords.some(kw => lowerIdea.includes(kw))) {
      return category;
    }
  }
  return "general";
}
