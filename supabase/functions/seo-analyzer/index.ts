import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkRateLimit, getUserTier, getClientIP, rateLimitResponse } from "../_shared/rate-limiter.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SEOIssue {
  type: 'error' | 'warning' | 'info';
  message: string;
  fix?: string;
}

interface SEOAnalysis {
  score: number;
  issues: SEOIssue[];
  metadata: {
    title: string | null;
    description: string | null;
    canonical: string | null;
    ogTitle: string | null;
    ogDescription: string | null;
    ogImage: string | null;
  };
  technical: {
    hasViewport: boolean;
    hasCharset: boolean;
    hasLang: boolean;
    imageCount: number;
    imagesWithAlt: number;
    headingStructure: string[];
    linkCount: number;
    wordCount: number;
  };
}

function analyzeHTML(html: string): SEOAnalysis {
  const issues: SEOIssue[] = [];
  let score = 100;

  // Extract metadata
  const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : null;

  const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i);
  const description = descMatch ? descMatch[1] : null;

  const canonicalMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i);
  const canonical = canonicalMatch ? canonicalMatch[1] : null;

  const ogTitleMatch = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["']/i);
  const ogTitle = ogTitleMatch ? ogTitleMatch[1] : null;

  const ogDescMatch = html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']*)["']/i);
  const ogDescription = ogDescMatch ? ogDescMatch[1] : null;

  const ogImageMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']*)["']/i);
  const ogImage = ogImageMatch ? ogImageMatch[1] : null;

  // Technical checks
  const hasViewport = /<meta[^>]*name=["']viewport["']/i.test(html);
  const hasCharset = /<meta[^>]*charset=/i.test(html);
  const hasLang = /<html[^>]*lang=/i.test(html);

  // Count images and check alt attributes
  const imgMatches = html.match(/<img[^>]*>/gi) || [];
  const imageCount = imgMatches.length;
  const imagesWithAlt = imgMatches.filter(img => /alt=["'][^"']+["']/i.test(img)).length;

  // Heading structure
  const headingMatches = html.match(/<h[1-6][^>]*>/gi) || [];
  const headingStructure = headingMatches.map(h => h.match(/h([1-6])/i)?.[1] || '').filter(Boolean);

  // Count links
  const linkCount = (html.match(/<a[^>]*href/gi) || []).length;

  // Word count (rough estimate)
  const textContent = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const wordCount = textContent.split(' ').filter(w => w.length > 0).length;

  // Analyze issues

  // Title checks
  if (!title) {
    issues.push({ type: 'error', message: 'Missing page title', fix: 'Add a <title> tag' });
    score -= 15;
  } else if (title.length < 30) {
    issues.push({ type: 'warning', message: 'Title is too short (under 30 characters)', fix: 'Expand title to 30-60 characters' });
    score -= 5;
  } else if (title.length > 60) {
    issues.push({ type: 'warning', message: 'Title is too long (over 60 characters)', fix: 'Shorten to under 60 characters' });
    score -= 5;
  }

  // Meta description checks
  if (!description) {
    issues.push({ type: 'error', message: 'Missing meta description', fix: 'Add a meta description tag' });
    score -= 15;
  } else if (description.length < 120) {
    issues.push({ type: 'warning', message: 'Meta description is too short', fix: 'Expand to 120-160 characters' });
    score -= 5;
  } else if (description.length > 160) {
    issues.push({ type: 'warning', message: 'Meta description is too long', fix: 'Shorten to under 160 characters' });
    score -= 5;
  }

  // Open Graph checks
  if (!ogTitle) {
    issues.push({ type: 'warning', message: 'Missing Open Graph title', fix: 'Add og:title meta tag' });
    score -= 5;
  }
  if (!ogDescription) {
    issues.push({ type: 'warning', message: 'Missing Open Graph description', fix: 'Add og:description meta tag' });
    score -= 5;
  }
  if (!ogImage) {
    issues.push({ type: 'warning', message: 'Missing Open Graph image', fix: 'Add og:image meta tag for social sharing' });
    score -= 5;
  }

  // Technical checks
  if (!hasViewport) {
    issues.push({ type: 'error', message: 'Missing viewport meta tag', fix: 'Add viewport meta for mobile responsiveness' });
    score -= 10;
  }
  if (!hasCharset) {
    issues.push({ type: 'warning', message: 'Missing charset declaration', fix: 'Add <meta charset="UTF-8">' });
    score -= 5;
  }
  if (!hasLang) {
    issues.push({ type: 'warning', message: 'Missing language attribute', fix: 'Add lang attribute to <html> tag' });
    score -= 5;
  }

  // Image alt text
  if (imageCount > 0 && imagesWithAlt < imageCount) {
    const missing = imageCount - imagesWithAlt;
    issues.push({ 
      type: 'warning', 
      message: `${missing} image(s) missing alt text`, 
      fix: 'Add descriptive alt attributes to all images' 
    });
    score -= Math.min(10, missing * 2);
  }

  // Heading structure
  const h1Count = headingStructure.filter(h => h === '1').length;
  if (h1Count === 0) {
    issues.push({ type: 'error', message: 'Missing H1 heading', fix: 'Add a single H1 heading' });
    score -= 10;
  } else if (h1Count > 1) {
    issues.push({ type: 'warning', message: 'Multiple H1 headings found', fix: 'Use only one H1 per page' });
    score -= 5;
  }

  // Content length
  if (wordCount < 300) {
    issues.push({ type: 'info', message: 'Page has thin content (under 300 words)', fix: 'Consider adding more content' });
    score -= 5;
  }

  // Canonical
  if (!canonical) {
    issues.push({ type: 'info', message: 'Missing canonical URL', fix: 'Add canonical link for SEO' });
    score -= 3;
  }

  return {
    score: Math.max(0, score),
    issues,
    metadata: {
      title,
      description,
      canonical,
      ogTitle,
      ogDescription,
      ogImage,
    },
    technical: {
      hasViewport,
      hasCharset,
      hasLang,
      imageCount,
      imagesWithAlt,
      headingStructure,
      linkCount,
      wordCount,
    },
  };
}

function generateSitemap(pages: { slug: string; title: string }[], baseUrl: string): string {
  const urls = pages.map(page => `
  <url>
    <loc>${baseUrl}/${page.slug === 'home' ? '' : page.slug}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${page.slug === 'home' ? '1.0' : '0.8'}</priority>
  </url>`).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
}

function generateRobotsTxt(baseUrl: string, disallowPaths: string[] = []): string {
  const disallows = disallowPaths.map(p => `Disallow: ${p}`).join('\n');
  return `User-agent: *
Allow: /
${disallows}

Sitemap: ${baseUrl}/sitemap.xml`;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Rate limiting
    const clientIP = getClientIP(req);
    const authHeader = req.headers.get('Authorization');
    let userId: string | null = null;
    
    if (authHeader) {
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_ANON_KEY') ?? ''
      );
      const token = authHeader.replace('Bearer ', '');
      const { data: { user } } = await supabase.auth.getUser(token);
      userId = user?.id || null;
    }
    
    const tier = userId ? await getUserTier(userId) : 'free';
    const rateCheck = await checkRateLimit(userId || clientIP, 'seo-analyzer', tier, false);
    if (!rateCheck.allowed) {
      return rateLimitResponse(rateCheck);
    }
    
    const { action, html, pages, baseUrl, disallowPaths } = await req.json();

    switch (action) {
      case 'analyze': {
        if (!html) {
          return new Response(
            JSON.stringify({ error: 'HTML content is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        const analysis = analyzeHTML(html);
        return new Response(
          JSON.stringify(analysis),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'sitemap': {
        if (!pages || !baseUrl) {
          return new Response(
            JSON.stringify({ error: 'Pages and baseUrl are required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        const sitemap = generateSitemap(pages, baseUrl);
        return new Response(
          JSON.stringify({ sitemap }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'robots': {
        if (!baseUrl) {
          return new Response(
            JSON.stringify({ error: 'baseUrl is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        const robots = generateRobotsTxt(baseUrl, disallowPaths || []);
        return new Response(
          JSON.stringify({ robots }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action. Use: analyze, sitemap, or robots' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error: unknown) {
    console.error('SEO analyzer error:', error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
