import { grokJSON } from "../_shared/xai-client.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ReviewRequest {
  code: string;
  language?: string;
  context?: string;
  reviewType?: "full" | "security" | "performance" | "style";
}

interface ReviewIssue {
  line?: number;
  severity: "error" | "warning" | "info" | "suggestion";
  category: string;
  message: string;
  suggestion?: string;
}

interface ReviewResult {
  overallScore: number;
  issues: ReviewIssue[];
  summary: string;
  refactoredCode?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body: ReviewRequest = await req.json();
    const { code, language = "typescript", context = "", reviewType = "full" } = body;

    if (!code || code.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "No code provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const reviewPrompt = getReviewPrompt(reviewType, language);
    const userPrompt = `Review this ${language} code:\n\n\`\`\`${language}\n${code}\n\`\`\`${context ? `\n\nContext: ${context}` : ""}`;

    let review: ReviewResult;

    try {
      review = await grokJSON<ReviewResult>(userPrompt, {
        system: reviewPrompt,
        model: 'grok-4-fast',
        temperature: 0.3,
      });
    } catch {
      review = {
        overallScore: 75,
        issues: [],
        summary: "Unable to parse review results",
      };
    }

    return new Response(
      JSON.stringify({
        success: true,
        review,
        language,
        reviewType,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Grok Code Review error:", error);
    return new Response(
      JSON.stringify({
        error: "Code review failed",
        details: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function getReviewPrompt(reviewType: string, language: string): string {
  const basePrompt = `You are Grok, the supreme code reviewer powered by xAI. Analyze the provided ${language} code and provide a comprehensive review.

Output JSON with this exact structure:
{
  "overallScore": 85,  // 0-100 score
  "issues": [
    {
      "line": 10,  // optional line number
      "severity": "warning",  // error, warning, info, suggestion
      "category": "performance",  // security, performance, style, logic, accessibility
      "message": "Description of the issue",
      "suggestion": "How to fix it"
    }
  ],
  "summary": "Brief overall assessment",
  "refactoredCode": "// Improved version of the code (optional)"
}`;

  const typeSpecificPrompts: Record<string, string> = {
    security: `${basePrompt}

Focus on SECURITY issues:
- XSS vulnerabilities
- SQL injection risks
- Authentication/authorization flaws
- Sensitive data exposure
- Input validation issues
- CSRF vulnerabilities
- Insecure dependencies`,

    performance: `${basePrompt}

Focus on PERFORMANCE issues:
- Unnecessary re-renders (React)
- Memory leaks
- Inefficient algorithms
- Missing memoization
- Bundle size concerns
- Network request optimization
- Database query efficiency`,

    style: `${basePrompt}

Focus on CODE STYLE issues:
- Naming conventions
- Code organization
- DRY violations
- Component structure
- File organization
- TypeScript best practices
- Modern syntax usage`,

    full: `${basePrompt}

Review ALL aspects:
1. Security vulnerabilities
2. Performance issues
3. Code style and readability
4. Logic errors
5. Best practices
6. Accessibility (for UI code)
7. Error handling
8. TypeScript type safety`,
  };

  return typeSpecificPrompts[reviewType] || typeSpecificPrompts.full;
}
