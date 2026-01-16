const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface TestRequest {
  action: "generate_unit" | "generate_integration" | "analyze_coverage";
  code: string;
  componentName?: string;
  framework?: "vitest" | "jest";
}

interface TestCase {
  name: string;
  type: "unit" | "integration" | "e2e";
  code: string;
  description: string;
}

interface TestResult {
  tests: TestCase[];
  setupCode?: string;
  mockCode?: string;
  summary: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body: TestRequest = await req.json();
    const { action, code, componentName = "Component", framework = "vitest" } = body;

    if (!code || code.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "No code provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    switch (action) {
      case "generate_unit":
        return await generateUnitTests(code, componentName, framework);
      
      case "generate_integration":
        return await generateIntegrationTests(code, componentName, framework);
      
      case "analyze_coverage":
        return await analyzeCoverage(code, componentName);
      
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Grok Testing error:", error);
    return new Response(
      JSON.stringify({
        error: "Test generation failed",
        details: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function generateUnitTests(
  code: string,
  componentName: string,
  framework: string
): Promise<Response> {
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || Deno.env.get("SUPABASE_PROJECT_ID") || "",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        {
          role: "system",
          content: `You are Grok, expert test writer. Generate comprehensive unit tests using ${framework}.

Output JSON with this structure:
{
  "tests": [
    {
      "name": "test name",
      "type": "unit",
      "code": "complete test code",
      "description": "what this test verifies"
    }
  ],
  "setupCode": "// imports and setup code",
  "mockCode": "// mock definitions if needed",
  "summary": "Brief overview of test coverage"
}

Best practices:
- Test happy paths and edge cases
- Mock external dependencies
- Use descriptive test names
- Test error handling
- Use proper assertions
- Follow AAA pattern (Arrange, Act, Assert)`,
        },
        {
          role: "user",
          content: `Generate unit tests for this React component called "${componentName}":\n\n\`\`\`typescript\n${code}\n\`\`\``,
        },
      ],
      max_tokens: 4000,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    throw new Error(`AI test generation failed: ${response.status}`);
  }

  const data = await response.json();
  let result: TestResult;

  try {
    result = JSON.parse(data.choices?.[0]?.message?.content || "{}");
  } catch {
    result = {
      tests: [],
      summary: "Unable to generate tests",
    };
  }

  return new Response(
    JSON.stringify({
      success: true,
      ...result,
      framework,
      componentName,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function generateIntegrationTests(
  code: string,
  componentName: string,
  framework: string
): Promise<Response> {
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || Deno.env.get("SUPABASE_PROJECT_ID") || "",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        {
          role: "system",
          content: `You are Grok, expert test writer. Generate integration tests using ${framework} with React Testing Library.

Output JSON with this structure:
{
  "tests": [
    {
      "name": "test name",
      "type": "integration",
      "code": "complete test code",
      "description": "what this test verifies"
    }
  ],
  "setupCode": "// imports and render setup",
  "mockCode": "// API mocks, context providers",
  "summary": "Brief overview of test coverage"
}

Focus on:
- User interactions (click, type, submit)
- Component integration with context/providers
- API call integration
- Route transitions
- Form submissions
- State persistence`,
        },
        {
          role: "user",
          content: `Generate integration tests for "${componentName}":\n\n\`\`\`typescript\n${code}\n\`\`\``,
        },
      ],
      max_tokens: 4000,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    throw new Error(`AI test generation failed: ${response.status}`);
  }

  const data = await response.json();
  let result: TestResult;

  try {
    result = JSON.parse(data.choices?.[0]?.message?.content || "{}");
  } catch {
    result = {
      tests: [],
      summary: "Unable to generate tests",
    };
  }

  return new Response(
    JSON.stringify({
      success: true,
      ...result,
      framework,
      componentName,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function analyzeCoverage(
  code: string,
  componentName: string
): Promise<Response> {
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || Deno.env.get("SUPABASE_PROJECT_ID") || "",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        {
          role: "system",
          content: `You are Grok, test coverage analyst. Analyze the code and identify what tests are needed.

Output JSON:
{
  "analysis": {
    "estimatedCoverage": 0,
    "criticalPaths": ["list of critical code paths"],
    "untestedAreas": ["areas that need tests"],
    "testPriorities": [
      {
        "area": "function/feature name",
        "priority": "high/medium/low",
        "reason": "why this needs testing"
      }
    ]
  },
  "recommendations": [
    "specific test recommendations"
  ],
  "summary": "overall assessment"
}`,
        },
        {
          role: "user",
          content: `Analyze test coverage needs for "${componentName}":\n\n\`\`\`typescript\n${code}\n\`\`\``,
        },
      ],
      max_tokens: 2000,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    throw new Error(`AI analysis failed: ${response.status}`);
  }

  const data = await response.json();
  let result;

  try {
    result = JSON.parse(data.choices?.[0]?.message?.content || "{}");
  } catch {
    result = {
      analysis: { estimatedCoverage: 0, criticalPaths: [], untestedAreas: [] },
      recommendations: [],
      summary: "Unable to analyze",
    };
  }

  return new Response(
    JSON.stringify({
      success: true,
      ...result,
      componentName,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
