import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TestRequest {
  action: 'run_auth_test' | 'run_form_test' | 'run_navigation_test' | 'run_accessibility_audit' | 'run_performance_audit' | 'run_security_scan' | 'run_full_test';
  projectId: string;
  sessionId?: string;
  agentId?: string;
  config?: Record<string, any>;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, projectId, sessionId, agentId, config } = await req.json() as TestRequest;

    // Get project details
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (projectError || !project) {
      throw new Error('Project not found');
    }

    // Get project content for analysis
    const projectContent = await getProjectContent(supabase, projectId);

    let results;
    switch (action) {
      case 'run_auth_test':
        results = await runAuthTest(supabase, projectId, projectContent, config);
        break;
      case 'run_form_test':
        results = await runFormTest(projectContent, config);
        break;
      case 'run_navigation_test':
        results = await runNavigationTest(projectContent, config);
        break;
      case 'run_accessibility_audit':
        results = await runAccessibilityAudit(projectContent, config);
        break;
      case 'run_performance_audit':
        results = await runPerformanceAudit(projectContent, config);
        break;
      case 'run_security_scan':
        results = await runSecurityScan(projectContent, config);
        break;
      case 'run_full_test':
        results = await runFullTest(supabase, projectId, projectContent, config);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    // Record findings if session provided
    if (sessionId && results.findings) {
      const runId = 'runId' in results ? results.runId : null;
      for (const finding of results.findings) {
        await supabase.from('synthetic_findings').insert({
          run_id: runId,
          session_id: sessionId,
          finding_type: finding.type,
          severity: finding.severity,
          title: finding.title,
          description: finding.description,
          element_path: finding.elementPath,
          screenshot_url: finding.screenshot,
          suggested_fix: finding.suggestedFix,
          auto_fixable: finding.autoFixable || false,
          metadata: finding.metadata || {}
        });
      }
    }

    // Update agent metrics and record learning signals
    if (agentId) {
      await updateAgentMetrics(supabase, agentId, results);
      await recordLearningSignals(supabase, agentId, results, projectId);
    }

    return new Response(
      JSON.stringify({ success: true, results }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Agent runner error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

async function getProjectContent(supabase: any, projectId: string) {
  // Get project files
  const { data: files } = await supabase
    .from('project_files')
    .select('*')
    .eq('project_id', projectId);

  // Get project versions for content
  const { data: versions } = await supabase
    .from('project_versions')
    .select('*')
    .eq('project_id', projectId)
    .order('version_number', { ascending: false })
    .limit(1);

  const latestVersion = versions?.[0];

  return {
    files: files || [],
    html: latestVersion?.html_content || '',
    css: latestVersion?.css_content || '',
    js: latestVersion?.js_content || '',
    metadata: latestVersion?.metadata || {}
  };
}

async function runAuthTest(supabase: any, projectId: string, content: any, config?: any) {
  const findings: any[] = [];
  const htmlContent = content.html.toLowerCase();

  // Check for auth-related elements
  const hasLoginForm = htmlContent.includes('login') || htmlContent.includes('sign in') || htmlContent.includes('signin');
  const hasSignupForm = htmlContent.includes('signup') || htmlContent.includes('sign up') || htmlContent.includes('register');
  const hasPasswordField = htmlContent.includes('type="password"') || htmlContent.includes("type='password'");
  const hasEmailField = htmlContent.includes('type="email"') || htmlContent.includes("type='email'");

  // Check for protected routes
  const hasProtectedRoute = content.js.includes('ProtectedRoute') || content.js.includes('requireAuth');

  // Auth implementation checks
  if (hasLoginForm && !hasPasswordField) {
    findings.push({
      type: 'auth',
      severity: 'high',
      title: 'Login form missing password field',
      description: 'Login form detected but no password input field found',
      suggestedFix: 'Add a password input field with type="password"',
      autoFixable: false
    });
  }

  if (!hasLoginForm && hasProtectedRoute) {
    findings.push({
      type: 'auth',
      severity: 'critical',
      title: 'Protected routes without login',
      description: 'Project has protected routes but no visible login form',
      suggestedFix: 'Add a login form or authentication page',
      autoFixable: false
    });
  }

  // Security checks
  if (content.js.includes('localStorage.setItem') && content.js.includes('password')) {
    findings.push({
      type: 'security',
      severity: 'critical',
      title: 'Password stored in localStorage',
      description: 'Passwords should never be stored in localStorage',
      suggestedFix: 'Use secure session management instead of localStorage for sensitive data',
      autoFixable: false
    });
  }

  // Check for HTTPS enforcement
  if (content.js.includes('http://') && !content.js.includes('localhost')) {
    findings.push({
      type: 'security',
      severity: 'high',
      title: 'Non-HTTPS URLs detected',
      description: 'Using HTTP instead of HTTPS for external resources',
      suggestedFix: 'Change all HTTP URLs to HTTPS',
      autoFixable: true
    });
  }

  return {
    testType: 'auth',
    passed: findings.filter(f => f.severity === 'critical').length === 0,
    findings,
    summary: {
      hasLogin: hasLoginForm,
      hasSignup: hasSignupForm,
      hasProtectedRoutes: hasProtectedRoute,
      criticalIssues: findings.filter(f => f.severity === 'critical').length
    }
  };
}

async function runFormTest(content: any, config?: any) {
  const findings: any[] = [];
  const htmlContent = content.html;

  // Find all forms
  const formMatches = htmlContent.match(/<form[^>]*>[\s\S]*?<\/form>/gi) || [];
  const inputMatches = htmlContent.match(/<input[^>]*>/gi) || [];

  // Check for form validation
  const hasRequiredFields = htmlContent.includes('required');
  const hasPatternValidation = htmlContent.includes('pattern=');
  const hasClientValidation = content.js.includes('validate') || content.js.includes('Validation');

  // Form accessibility checks
  for (const input of inputMatches) {
    if (!input.includes('id=') && !input.includes('aria-label')) {
      findings.push({
        type: 'accessibility',
        severity: 'medium',
        title: 'Input missing identification',
        description: 'Input field without id or aria-label for accessibility',
        elementPath: input.substring(0, 100),
        suggestedFix: 'Add id and corresponding label, or aria-label attribute',
        autoFixable: true
      });
      break; // Only report once
    }
  }

  // Check for form submission handling
  if (formMatches.length > 0 && !content.js.includes('onSubmit') && !content.js.includes('handleSubmit')) {
    findings.push({
      type: 'functionality',
      severity: 'high',
      title: 'Form without submit handler',
      description: 'Forms detected but no submit handler found',
      suggestedFix: 'Add onSubmit handler to process form data',
      autoFixable: false
    });
  }

  // Check for CSRF protection
  if (formMatches.length > 0 && !htmlContent.includes('csrf') && !htmlContent.includes('_token')) {
    findings.push({
      type: 'security',
      severity: 'medium',
      title: 'Forms without CSRF protection',
      description: 'Forms should include CSRF tokens for security',
      suggestedFix: 'Add CSRF token handling if forms submit to external endpoints',
      autoFixable: false
    });
  }

  return {
    testType: 'forms',
    passed: findings.filter(f => f.severity === 'critical' || f.severity === 'high').length === 0,
    findings,
    summary: {
      formsFound: formMatches.length,
      inputsFound: inputMatches.length,
      hasValidation: hasRequiredFields || hasPatternValidation || hasClientValidation
    }
  };
}

async function runNavigationTest(content: any, config?: any) {
  const findings: any[] = [];
  const htmlContent = content.html;

  // Find all links
  const linkMatches = htmlContent.match(/<a[^>]*href=[^>]*>/gi) || [];
  const internalLinks: string[] = [];
  const externalLinks: string[] = [];

  for (const link of linkMatches) {
    const hrefMatch = link.match(/href=["']([^"']*)["']/);
    if (hrefMatch) {
      const href = hrefMatch[1];
      if (href.startsWith('http://') || href.startsWith('https://')) {
        externalLinks.push(href);
      } else if (!href.startsWith('#') && !href.startsWith('javascript:')) {
        internalLinks.push(href);
      }
    }
  }

  // Check for broken link patterns
  for (const link of internalLinks) {
    if (link.includes('undefined') || link.includes('null')) {
      findings.push({
        type: 'bug',
        severity: 'high',
        title: 'Potentially broken link',
        description: `Link contains undefined/null: ${link}`,
        suggestedFix: 'Fix the dynamic link generation',
        autoFixable: false
      });
    }
  }

  // Check for navigation component
  const hasNav = htmlContent.includes('<nav') || htmlContent.includes('role="navigation"');
  const hasHeader = htmlContent.includes('<header');
  const hasFooter = htmlContent.includes('<footer');

  if (!hasNav && internalLinks.length > 3) {
    findings.push({
      type: 'ux',
      severity: 'medium',
      title: 'Missing navigation component',
      description: 'Multiple links but no semantic nav element',
      suggestedFix: 'Wrap navigation links in a <nav> element',
      autoFixable: true
    });
  }

  // Check for skip links (accessibility)
  if (!htmlContent.includes('skip') && !htmlContent.includes('Skip to')) {
    findings.push({
      type: 'accessibility',
      severity: 'low',
      title: 'Missing skip link',
      description: 'No skip-to-content link for keyboard users',
      suggestedFix: 'Add a skip link at the start of the page',
      autoFixable: true
    });
  }

  return {
    testType: 'navigation',
    passed: findings.filter(f => f.severity === 'critical' || f.severity === 'high').length === 0,
    findings,
    summary: {
      internalLinks: internalLinks.length,
      externalLinks: externalLinks.length,
      hasNav,
      hasHeader,
      hasFooter
    }
  };
}

async function runAccessibilityAudit(content: any, config?: any) {
  const findings: any[] = [];
  const htmlContent = content.html;

  // Check for alt text on images
  const imgMatches = htmlContent.match(/<img[^>]*>/gi) || [];
  let imagesWithoutAlt = 0;
  for (const img of imgMatches) {
    if (!img.includes('alt=')) {
      imagesWithoutAlt++;
    }
  }

  if (imagesWithoutAlt > 0) {
    findings.push({
      type: 'accessibility',
      severity: 'high',
      title: 'Images missing alt text',
      description: `${imagesWithoutAlt} image(s) found without alt attributes`,
      suggestedFix: 'Add descriptive alt text to all images',
      autoFixable: false
    });
  }

  // Check for heading hierarchy
  const h1Count = (htmlContent.match(/<h1/gi) || []).length;
  const h2Count = (htmlContent.match(/<h2/gi) || []).length;
  const h3Count = (htmlContent.match(/<h3/gi) || []).length;

  if (h1Count === 0) {
    findings.push({
      type: 'accessibility',
      severity: 'high',
      title: 'Missing H1 heading',
      description: 'Page should have exactly one H1 element',
      suggestedFix: 'Add a main H1 heading to the page',
      autoFixable: false
    });
  } else if (h1Count > 1) {
    findings.push({
      type: 'accessibility',
      severity: 'medium',
      title: 'Multiple H1 headings',
      description: `Found ${h1Count} H1 elements, should only have one`,
      suggestedFix: 'Use only one H1 per page, use H2+ for other headings',
      autoFixable: false
    });
  }

  // Check for color contrast (basic)
  if (content.css.includes('color: #fff') && content.css.includes('background: #fff')) {
    findings.push({
      type: 'accessibility',
      severity: 'critical',
      title: 'Poor color contrast detected',
      description: 'White text on white background detected',
      suggestedFix: 'Ensure sufficient color contrast ratio (4.5:1 minimum)',
      autoFixable: false
    });
  }

  // Check for focus indicators
  if (content.css.includes('outline: none') || content.css.includes('outline:none')) {
    findings.push({
      type: 'accessibility',
      severity: 'high',
      title: 'Focus indicators removed',
      description: 'Outline removal detected which harms keyboard navigation',
      suggestedFix: 'Provide visible focus indicators for interactive elements',
      autoFixable: true
    });
  }

  // Check for semantic HTML
  const hasMain = htmlContent.includes('<main');
  const hasArticle = htmlContent.includes('<article');
  const hasSection = htmlContent.includes('<section');

  if (!hasMain) {
    findings.push({
      type: 'accessibility',
      severity: 'medium',
      title: 'Missing main landmark',
      description: 'No <main> element found',
      suggestedFix: 'Wrap main content in a <main> element',
      autoFixable: true
    });
  }

  // Check for language attribute
  if (!htmlContent.includes('lang=')) {
    findings.push({
      type: 'accessibility',
      severity: 'medium',
      title: 'Missing language attribute',
      description: 'HTML element should have a lang attribute',
      suggestedFix: 'Add lang="en" (or appropriate language) to <html> element',
      autoFixable: true
    });
  }

  // Calculate WCAG score
  const criticalCount = findings.filter(f => f.severity === 'critical').length;
  const highCount = findings.filter(f => f.severity === 'high').length;
  const wcagScore = Math.max(0, 100 - (criticalCount * 25) - (highCount * 10));

  return {
    testType: 'accessibility',
    passed: criticalCount === 0 && highCount === 0,
    findings,
    summary: {
      wcagScore,
      h1Count,
      h2Count,
      h3Count,
      imagesWithoutAlt,
      hasSemanticStructure: hasMain && (hasArticle || hasSection)
    }
  };
}

async function runPerformanceAudit(content: any, config?: any) {
  const findings: any[] = [];

  // Check for large inline styles
  const inlineStyleMatches = content.html.match(/style="[^"]{100,}"/gi) || [];
  if (inlineStyleMatches.length > 0) {
    findings.push({
      type: 'performance',
      severity: 'medium',
      title: 'Large inline styles detected',
      description: `${inlineStyleMatches.length} element(s) with large inline styles`,
      suggestedFix: 'Move large inline styles to CSS classes',
      autoFixable: true
    });
  }

  // Check for unoptimized images
  const imgMatches = content.html.match(/<img[^>]*>/gi) || [];
  let unoptimizedImages = 0;
  for (const img of imgMatches) {
    if (!img.includes('loading=') && !img.includes('lazy')) {
      unoptimizedImages++;
    }
  }

  if (unoptimizedImages > 2) {
    findings.push({
      type: 'performance',
      severity: 'medium',
      title: 'Images without lazy loading',
      description: `${unoptimizedImages} images could benefit from lazy loading`,
      suggestedFix: 'Add loading="lazy" to images below the fold',
      autoFixable: true
    });
  }

  // Check for render-blocking resources
  const hasAsyncScripts = content.html.includes('async') || content.html.includes('defer');
  if (!hasAsyncScripts && content.html.includes('<script')) {
    findings.push({
      type: 'performance',
      severity: 'low',
      title: 'Potentially render-blocking scripts',
      description: 'Scripts without async/defer may block rendering',
      suggestedFix: 'Add async or defer to non-critical scripts',
      autoFixable: true
    });
  }

  // Check bundle size (approximate)
  const totalSize = content.html.length + content.css.length + content.js.length;
  if (totalSize > 500000) {
    findings.push({
      type: 'performance',
      severity: 'high',
      title: 'Large bundle size',
      description: `Total content size is approximately ${Math.round(totalSize / 1024)}KB`,
      suggestedFix: 'Consider code splitting and lazy loading',
      autoFixable: false
    });
  }

  // Check for console.log statements
  const consoleLogCount = (content.js.match(/console\.log/gi) || []).length;
  if (consoleLogCount > 5) {
    findings.push({
      type: 'performance',
      severity: 'low',
      title: 'Multiple console.log statements',
      description: `Found ${consoleLogCount} console.log statements`,
      suggestedFix: 'Remove console.log statements in production',
      autoFixable: true
    });
  }

  // Calculate performance score
  const criticalCount = findings.filter(f => f.severity === 'critical').length;
  const highCount = findings.filter(f => f.severity === 'high').length;
  const mediumCount = findings.filter(f => f.severity === 'medium').length;
  const perfScore = Math.max(0, 100 - (criticalCount * 30) - (highCount * 15) - (mediumCount * 5));

  return {
    testType: 'performance',
    passed: criticalCount === 0 && highCount === 0,
    findings,
    summary: {
      performanceScore: perfScore,
      totalSizeKB: Math.round(totalSize / 1024),
      unoptimizedImages,
      consoleLogCount
    }
  };
}

async function runSecurityScan(content: any, config?: any) {
  const findings: any[] = [];

  // Check for XSS vulnerabilities
  if (content.js.includes('innerHTML') && !content.js.includes('sanitize')) {
    findings.push({
      type: 'security',
      severity: 'high',
      title: 'Potential XSS vulnerability',
      description: 'innerHTML used without apparent sanitization',
      suggestedFix: 'Use DOMPurify or similar to sanitize HTML content',
      autoFixable: false
    });
  }

  if (content.js.includes('dangerouslySetInnerHTML')) {
    findings.push({
      type: 'security',
      severity: 'high',
      title: 'dangerouslySetInnerHTML usage',
      description: 'Using dangerouslySetInnerHTML requires careful sanitization',
      suggestedFix: 'Ensure all content passed is properly sanitized',
      autoFixable: false
    });
  }

  // Check for exposed API keys
  const apiKeyPatterns = [
    /api[_-]?key\s*[:=]\s*["'][a-zA-Z0-9]{20,}["']/gi,
    /sk[_-]live[_-][a-zA-Z0-9]+/gi,
    /pk[_-]live[_-][a-zA-Z0-9]+/gi
  ];

  for (const pattern of apiKeyPatterns) {
    if (pattern.test(content.js)) {
      findings.push({
        type: 'security',
        severity: 'critical',
        title: 'Exposed API key detected',
        description: 'Potential API key found in client-side code',
        suggestedFix: 'Move API keys to server-side environment variables',
        autoFixable: false
      });
      break;
    }
  }

  // Check for eval usage
  if (content.js.includes('eval(')) {
    findings.push({
      type: 'security',
      severity: 'critical',
      title: 'eval() usage detected',
      description: 'eval() can execute arbitrary code and is a security risk',
      suggestedFix: 'Replace eval() with safer alternatives',
      autoFixable: false
    });
  }

  // Check for HTTP in production resources
  const httpMatches = content.html.match(/http:\/\/(?!localhost)/gi) || [];
  if (httpMatches.length > 0) {
    findings.push({
      type: 'security',
      severity: 'medium',
      title: 'Non-secure HTTP resources',
      description: `${httpMatches.length} HTTP (non-HTTPS) resource(s) detected`,
      suggestedFix: 'Change all HTTP URLs to HTTPS',
      autoFixable: true
    });
  }

  // Check for sensitive data in localStorage
  if (content.js.includes('localStorage') && 
      (content.js.includes('token') || content.js.includes('password') || content.js.includes('secret'))) {
    findings.push({
      type: 'security',
      severity: 'medium',
      title: 'Sensitive data in localStorage',
      description: 'Potentially sensitive data stored in localStorage',
      suggestedFix: 'Use httpOnly cookies or secure session storage for sensitive data',
      autoFixable: false
    });
  }

  // Check for SQL injection patterns (if using raw queries)
  if (content.js.includes('execute_sql') || content.js.includes('raw(')) {
    findings.push({
      type: 'security',
      severity: 'high',
      title: 'Raw SQL execution detected',
      description: 'Raw SQL queries increase SQL injection risk',
      suggestedFix: 'Use parameterized queries or ORM methods',
      autoFixable: false
    });
  }

  const criticalCount = findings.filter(f => f.severity === 'critical').length;
  const highCount = findings.filter(f => f.severity === 'high').length;
  const securityScore = Math.max(0, 100 - (criticalCount * 30) - (highCount * 15));

  return {
    testType: 'security',
    passed: criticalCount === 0,
    findings,
    summary: {
      securityScore,
      criticalIssues: criticalCount,
      highIssues: highCount,
      totalIssues: findings.length
    }
  };
}

async function runFullTest(supabase: any, projectId: string, content: any, config?: any) {
  // Run all tests
  const [authResults, formResults, navResults, a11yResults, perfResults, securityResults] = await Promise.all([
    runAuthTest(supabase, projectId, content, config),
    runFormTest(content, config),
    runNavigationTest(content, config),
    runAccessibilityAudit(content, config),
    runPerformanceAudit(content, config),
    runSecurityScan(content, config)
  ]);

  // Combine all findings
  const allFindings = [
    ...authResults.findings,
    ...formResults.findings,
    ...navResults.findings,
    ...a11yResults.findings,
    ...perfResults.findings,
    ...securityResults.findings
  ];

  // Calculate overall score
  const criticalCount = allFindings.filter(f => f.severity === 'critical').length;
  const highCount = allFindings.filter(f => f.severity === 'high').length;
  const mediumCount = allFindings.filter(f => f.severity === 'medium').length;
  
  const overallScore = Math.max(0, Math.round(
    100 - (criticalCount * 25) - (highCount * 10) - (mediumCount * 3)
  ));

  return {
    testType: 'full',
    passed: criticalCount === 0 && highCount <= 2,
    overallScore,
    findings: allFindings,
    results: {
      auth: authResults,
      forms: formResults,
      navigation: navResults,
      accessibility: a11yResults,
      performance: perfResults,
      security: securityResults
    },
    summary: {
      totalFindings: allFindings.length,
      criticalCount,
      highCount,
      mediumCount,
      lowCount: allFindings.filter(f => f.severity === 'low').length,
      categoryCounts: {
        auth: authResults.findings.length,
        forms: formResults.findings.length,
        navigation: navResults.findings.length,
        accessibility: a11yResults.findings.length,
        performance: perfResults.findings.length,
        security: securityResults.findings.length
      }
    }
  };
}

async function updateAgentMetrics(supabase: any, agentId: string, results: any) {
  const today = new Date().toISOString().split('T')[0];
  
  // Upsert metrics for today
  const { data: existing } = await supabase
    .from('synthetic_agent_metrics')
    .select('*')
    .eq('agent_id', agentId)
    .eq('period_start', today)
    .single();

  if (existing) {
    await supabase
      .from('synthetic_agent_metrics')
      .update({
        tests_run: existing.tests_run + 1,
        bugs_found: existing.bugs_found + (results.findings?.length || 0)
      })
      .eq('id', existing.id);
  } else {
    await supabase
      .from('synthetic_agent_metrics')
      .insert({
        agent_id: agentId,
        period_start: today,
        tests_run: 1,
        bugs_found: results.findings?.length || 0
      });
  }
}

// Record learning signals for agent evolution system
async function recordLearningSignals(supabase: any, agentId: string, results: any, projectId: string) {
  const findings = results.findings || [];
  
  // Record each finding as a learning signal
  for (const finding of findings) {
    const patternFingerprint = `${agentId}_${finding.type}_${finding.severity}_${Date.now()}`;
    
    await supabase.from('agent_learning_signals').insert({
      agent_id: agentId,
      signal_type: 'finding_discovered',
      pattern_category: finding.type || 'general',
      pattern_fingerprint: patternFingerprint,
      outcome_positive: true,
      confidence_delta: finding.severity === 'critical' ? 0.1 : 
                        finding.severity === 'high' ? 0.05 : 
                        finding.severity === 'medium' ? 0.02 : 0.01,
      context: {
        project_id: projectId,
        test_type: results.testType,
        finding_title: finding.title,
        finding_severity: finding.severity
      }
    }).catch((e: Error) => console.log('Learning signal insert error:', e.message));
  }

  // Update agent evolution metrics if findings were discovered
  if (findings.length > 0) {
    try {
      // Increment patterns discovered and knowledge score
      const { data: evolution } = await supabase
        .from('synthetic_agent_evolution')
        .select('*')
        .eq('agent_id', agentId)
        .single();

      if (evolution) {
        const newKnowledgeScore = Math.min(100, (evolution.knowledge_score || 0) + findings.length * 0.5);
        const newPatternsLearned = (evolution.patterns_learned || 0) + findings.length;

        await supabase
          .from('synthetic_agent_evolution')
          .update({
            knowledge_score: newKnowledgeScore,
            patterns_learned: newPatternsLearned,
            last_evolution_check: new Date().toISOString()
          })
          .eq('agent_id', agentId);
      }
    } catch (e) {
      console.log('Evolution update skipped:', e);
    }
  }
}