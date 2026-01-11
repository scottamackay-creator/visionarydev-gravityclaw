import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Search,
  AlertTriangle,
  CheckCircle2,
  Info,
  RefreshCw,
  FileText,
  Globe,
  Share2,
  Loader2,
  Copy,
} from "lucide-react";
import { toast } from "sonner";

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

interface SEODashboardProps {
  html: string;
  projectUrl?: string;
  onUpdateMeta?: (metaType: string, value: string) => void;
}

export function SEODashboard({ html, projectUrl, onUpdateMeta }: SEODashboardProps) {
  const [analysis, setAnalysis] = useState<SEOAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [sitemap, setSitemap] = useState("");
  const [robotsTxt, setRobotsTxt] = useState("");

  const analyzeHTML = async () => {
    if (!html) {
      toast.error("No content to analyze");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("seo-analyzer", {
        body: { action: "analyze", html },
      });

      if (error) throw error;
      setAnalysis(data);
      
      // Pre-fill form with existing values
      if (data.metadata.title) setMetaTitle(data.metadata.title);
      if (data.metadata.description) setMetaDescription(data.metadata.description);
    } catch (error) {
      console.error("SEO analysis error:", error);
      toast.error("Failed to analyze SEO");
    } finally {
      setLoading(false);
    }
  };

  const generateSitemap = async () => {
    if (!projectUrl) {
      toast.error("Project URL required for sitemap");
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke("seo-analyzer", {
        body: {
          action: "sitemap",
          pages: [{ slug: "home", title: metaTitle || "Home" }],
          baseUrl: projectUrl,
        },
      });

      if (error) throw error;
      setSitemap(data.sitemap);
      toast.success("Sitemap generated");
    } catch (error) {
      console.error("Sitemap error:", error);
      toast.error("Failed to generate sitemap");
    }
  };

  const generateRobots = async () => {
    if (!projectUrl) {
      toast.error("Project URL required for robots.txt");
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke("seo-analyzer", {
        body: {
          action: "robots",
          baseUrl: projectUrl,
          disallowPaths: [],
        },
      });

      if (error) throw error;
      setRobotsTxt(data.robots);
      toast.success("robots.txt generated");
    } catch (error) {
      console.error("Robots error:", error);
      toast.error("Failed to generate robots.txt");
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500";
    if (score >= 50) return "text-yellow-500";
    return "text-red-500";
  };

  const getIssueIcon = (type: string) => {
    switch (type) {
      case 'error':
        return <AlertTriangle className="w-4 h-4 text-destructive" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return <Info className="w-4 h-4 text-blue-500" />;
    }
  };

  useEffect(() => {
    if (html) {
      analyzeHTML();
    }
  }, []);

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Search className="w-5 h-5" />
          SEO Dashboard
        </h2>
        <Button onClick={analyzeHTML} disabled={loading} variant="outline" size="sm">
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <RefreshCw className="w-4 h-4 mr-2" />
          )}
          Analyze
        </Button>
      </div>

      {analysis && (
        <>
          {/* Score Card */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-6">
                <div className="text-center">
                  <div className={`text-4xl font-bold ${getScoreColor(analysis.score)}`}>
                    {analysis.score}
                  </div>
                  <p className="text-sm text-muted-foreground">SEO Score</p>
                </div>
                <div className="flex-1">
                  <Progress value={analysis.score} className="h-3" />
                  <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                    <span>Poor</span>
                    <span>Needs Work</span>
                    <span>Good</span>
                    <span>Excellent</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="issues" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="issues">Issues ({analysis.issues.length})</TabsTrigger>
              <TabsTrigger value="meta">Meta Tags</TabsTrigger>
              <TabsTrigger value="technical">Technical</TabsTrigger>
              <TabsTrigger value="tools">Tools</TabsTrigger>
            </TabsList>

            <TabsContent value="issues" className="space-y-3 mt-4">
              {analysis.issues.length === 0 ? (
                <Card>
                  <CardContent className="flex items-center gap-3 py-6">
                    <CheckCircle2 className="w-6 h-6 text-green-500" />
                    <div>
                      <p className="font-medium">All checks passed!</p>
                      <p className="text-sm text-muted-foreground">Your page is well optimized for SEO</p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <ScrollArea className="h-[300px]">
                  <div className="space-y-2">
                    {analysis.issues.map((issue, i) => (
                      <Card key={i}>
                        <CardContent className="flex items-start gap-3 py-3">
                          {getIssueIcon(issue.type)}
                          <div className="flex-1">
                            <p className="text-sm font-medium">{issue.message}</p>
                            {issue.fix && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Fix: {issue.fix}
                              </p>
                            )}
                          </div>
                          <Badge variant={issue.type === 'error' ? 'destructive' : issue.type === 'warning' ? 'secondary' : 'outline'}>
                            {issue.type}
                          </Badge>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </TabsContent>

            <TabsContent value="meta" className="space-y-4 mt-4">
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Page Title ({metaTitle.length}/60 characters)</Label>
                  <Input
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder="Your page title"
                    maxLength={60}
                  />
                  {metaTitle.length > 60 && (
                    <p className="text-xs text-destructive">Title is too long</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Meta Description ({metaDescription.length}/160 characters)</Label>
                  <Textarea
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    placeholder="Describe your page..."
                    maxLength={160}
                    rows={3}
                  />
                </div>
                <Button onClick={() => onUpdateMeta?.('title', metaTitle)} variant="outline" size="sm">
                  Apply Changes
                </Button>
              </div>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Share2 className="w-4 h-4" />
                    Open Graph (Social Sharing)
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-1">
                  <p><strong>og:title:</strong> {analysis.metadata.ogTitle || "Not set"}</p>
                  <p><strong>og:description:</strong> {analysis.metadata.ogDescription || "Not set"}</p>
                  <p><strong>og:image:</strong> {analysis.metadata.ogImage || "Not set"}</p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="technical" className="space-y-3 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <Card>
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Viewport Meta</span>
                      {analysis.technical.hasViewport ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-destructive" />
                      )}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Charset</span>
                      {analysis.technical.hasCharset ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-destructive" />
                      )}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Language</span>
                      {analysis.technical.hasLang ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-destructive" />
                      )}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Word Count</span>
                      <Badge variant="outline">{analysis.technical.wordCount}</Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardContent className="py-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Images with Alt Text</span>
                    <span className="text-sm">
                      {analysis.technical.imagesWithAlt}/{analysis.technical.imageCount}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="py-4">
                  <div className="text-sm">
                    <strong>Heading Structure:</strong>{" "}
                    {analysis.technical.headingStructure.length > 0 
                      ? `H${analysis.technical.headingStructure.join(" → H")}`
                      : "No headings found"
                    }
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="tools" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Sitemap Generator
                  </CardTitle>
                  <CardDescription>Generate XML sitemap for search engines</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button onClick={generateSitemap} variant="outline" size="sm" className="w-full">
                    <Globe className="w-4 h-4 mr-2" />
                    Generate sitemap.xml
                  </Button>
                  {sitemap && (
                    <div className="relative">
                      <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto max-h-32">
                        {sitemap}
                      </pre>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="absolute top-2 right-2 h-6 w-6"
                        onClick={() => copyToClipboard(sitemap, "Sitemap")}
                      >
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    robots.txt Generator
                  </CardTitle>
                  <CardDescription>Control search engine crawling</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button onClick={generateRobots} variant="outline" size="sm" className="w-full">
                    <Globe className="w-4 h-4 mr-2" />
                    Generate robots.txt
                  </Button>
                  {robotsTxt && (
                    <div className="relative">
                      <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto">
                        {robotsTxt}
                      </pre>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="absolute top-2 right-2 h-6 w-6"
                        onClick={() => copyToClipboard(robotsTxt, "robots.txt")}
                      >
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </>
      )}

      {!analysis && !loading && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Search className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Click Analyze to check SEO</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
