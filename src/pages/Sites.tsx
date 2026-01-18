import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Globe, 
  ExternalLink, 
  Settings, 
  BarChart3, 
  Search, 
  Plus, 
  Shield, 
  AlertCircle,
  CheckCircle2,
  Clock
} from "lucide-react";
import { Link } from "react-router-dom";
import { CloudUsageCard } from "@/components/dashboard/CloudUsageCard";
import { useSubscriptionLimits } from "@/hooks/useSubscriptionLimits";
import { format } from "date-fns";

interface HostedSite {
  id: string;
  title: string;
  site_name: string | null;
  custom_domain: string | null;
  is_published: boolean;
  published_url: string | null;
  updated_at: string;
  health_score: number | null;
}

export default function Sites() {
  const { user } = useAuth();
  const limits = useSubscriptionLimits();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: sites, isLoading } = useQuery({
    queryKey: ["hosted-sites", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("id, title, site_name, is_published, published_url, updated_at")
        .eq("user_id", user?.id)
        .order("updated_at", { ascending: false });

      if (error) throw error;
      return (data || []).map(project => ({
        id: project.id,
        title: project.title,
        site_name: project.site_name,
        custom_domain: null,
        is_published: project.is_published,
        published_url: project.published_url,
        updated_at: project.updated_at,
        health_score: null,
      })) as HostedSite[];
    },
    enabled: !!user?.id,
  });

  const filteredSites = sites?.filter(
    (site) =>
      site.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      site.site_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      site.custom_domain?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const publishedCount = sites?.filter((s) => s.is_published).length || 0;
  const domainsCount = sites?.filter((s) => s.custom_domain).length || 0;

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Sites</h1>
            <p className="text-muted-foreground mt-1">
              Manage your hosted sites and domains
            </p>
          </div>
          <Button asChild>
            <Link to="/chat">
              <Plus className="w-4 h-4 mr-2" />
              New Site
            </Link>
          </Button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Globe className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{publishedCount}</p>
                <p className="text-xs text-muted-foreground">Published Sites</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary/10">
                <Shield className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{domainsCount}</p>
                <p className="text-xs text-muted-foreground">Custom Domains</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/10">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{limits.uptimeSLA}</p>
                <p className="text-xs text-muted-foreground">SLA Uptime</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Clock className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold capitalize">{limits.backupFrequency}</p>
                <p className="text-xs text-muted-foreground">Backups</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Sites List */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search sites..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Sites Grid */}
            {isLoading ? (
              <div className="grid gap-4">
                {[...Array(3)].map((_, i) => (
                  <Card key={i}>
                    <CardHeader>
                      <Skeleton className="h-5 w-48" />
                      <Skeleton className="h-4 w-32" />
                    </CardHeader>
                  </Card>
                ))}
              </div>
            ) : filteredSites?.length === 0 ? (
              <Card className="p-8 text-center">
                <Globe className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-semibold mb-2">No sites found</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {searchQuery
                    ? "Try a different search term"
                    : "Create your first site to get started"}
                </p>
                {!searchQuery && (
                  <Button asChild>
                    <Link to="/chat">
                      <Plus className="w-4 h-4 mr-2" />
                      Create Site
                    </Link>
                  </Button>
                )}
              </Card>
            ) : (
              <div className="grid gap-4">
                {filteredSites?.map((site) => (
                  <Card key={site.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <CardTitle className="text-lg flex items-center gap-2">
                            {site.title}
                            {site.is_published ? (
                              <Badge variant="outline" className="text-green-500 border-green-500/30">
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                Live
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-muted-foreground">
                                Draft
                              </Badge>
                            )}
                          </CardTitle>
                          <CardDescription className="flex flex-col gap-1">
                            {site.site_name && (
                              <a
                                href={`https://${site.site_name}.visionarydev.pro`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline flex items-center gap-1"
                              >
                                {site.site_name}.visionarydev.pro
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {site.custom_domain && (
                              <a
                                href={`https://${site.custom_domain}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-secondary hover:underline flex items-center gap-1"
                              >
                                <Shield className="w-3 h-3" />
                                {site.custom_domain}
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                          {site.health_score !== null && (
                            <Badge
                              variant="outline"
                              className={
                                site.health_score >= 80
                                  ? "text-green-500 border-green-500/30"
                                  : site.health_score >= 50
                                  ? "text-amber-500 border-amber-500/30"
                                  : "text-red-500 border-red-500/30"
                              }
                            >
                              {site.health_score}% Health
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">
                          Updated {format(new Date(site.updated_at), "MMM d, yyyy")}
                        </p>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm" asChild>
                            <Link to={`/project/${site.id}/analytics`}>
                              <BarChart3 className="w-4 h-4" />
                            </Link>
                          </Button>
                          <Button variant="ghost" size="sm" asChild>
                            <Link to={`/project/${site.id}/settings`}>
                              <Settings className="w-4 h-4" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <CloudUsageCard />

            {/* Quick Info */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Your Plan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Max Sites</span>
                  <span className="font-medium">
                    {limits.hostedSites === Infinity ? "Unlimited" : limits.hostedSites}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Custom Domains</span>
                  <span className="font-medium">
                    {limits.customDomains === Infinity ? "Unlimited" : limits.customDomains}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">CDN</span>
                  <Badge variant="outline" className="capitalize">
                    {limits.cdnType}
                  </Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Backups</span>
                  <span className="font-medium capitalize">{limits.backupFrequency}</span>
                </div>
                <Button asChild variant="outline" className="w-full mt-2">
                  <Link to="/pricing">Upgrade Plan</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
