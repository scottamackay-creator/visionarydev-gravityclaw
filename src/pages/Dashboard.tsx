import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import {
  LogOut,
  Settings,
  Folder,
  MoreHorizontal,
  Trash2,
  Moon,
  Sun,
  Volume2,
  Sparkles,
  Shield,
  Brain,
  Globe,
  ExternalLink,
  Pencil,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link } from "react-router-dom";
import { SubscriptionCard } from "@/components/dashboard/SubscriptionCard";
import { SubscriptionBadge } from "@/components/ui/subscription-badge";

interface Project {
  id: string;
  title: string;
  description: string | null;
  html_content: string | null;
  is_published: boolean;
  published_url: string | null;
  created_at: string;
  updated_at: string;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, profile, loading, signOut, updateProfile, isAdmin, subscriptionTier, isLifetime } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [createInput, setCreateInput] = useState("");

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchProjects();
    }
  }, [user]);

  const fetchProjects = async () => {
    const { data, error } = await supabase
      .from("projects")
      .select("id, title, description, html_content, is_published, published_url, created_at, updated_at")
      .order("updated_at", { ascending: false });

    if (!error && data) {
      setProjects(data);
    }
    setLoadingProjects(false);
  };

  const createProjectWithAI = async () => {
    if (!createInput.trim()) {
      toast({ title: "Please describe what you want to build" });
      return;
    }

    const { data, error } = await supabase
      .from("projects")
      .insert({
        user_id: user!.id,
        title: createInput.slice(0, 50) + (createInput.length > 50 ? "..." : ""),
        description: createInput,
      })
      .select()
      .single();

    if (error) {
      toast({ title: "Error creating project", description: error.message, variant: "destructive" });
    } else {
      navigate(`/chat/${data.id}`);
    }
  };

  const deleteProject = async (id: string) => {
    const { error } = await supabase.from("projects").delete().eq("id", id);

    if (error) {
      toast({ title: "Error deleting project", description: error.message, variant: "destructive" });
    } else {
      setProjects(projects.filter((p) => p.id !== id));
      toast({ title: "Project deleted" });
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  const handlePreferenceChange = async (key: string, value: boolean) => {
    const { error } = await updateProfile({ [key]: value } as any);
    if (error) {
      toast({ title: "Error updating preferences", description: error.message, variant: "destructive" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">V</span>
            </div>
            <span className="font-bold text-lg text-foreground">VisionaryDev</span>
          </Link>

          <div className="flex items-center gap-4">
            {isAdmin && (
              <Button variant="outline" size="sm" asChild className="gap-2">
                <Link to="/admin">
                  <Shield className="w-4 h-4" />
                  <span className="hidden sm:inline">Admin</span>
                </Link>
              </Button>
            )}
            <div className="flex items-center gap-2">
              <SubscriptionBadge tier={subscriptionTier} isLifetime={isLifetime} size="sm" />
              <span className="text-sm text-muted-foreground hidden sm:block">
                {profile?.display_name || user?.email}
              </span>
            </div>
            <Button variant="outline" size="sm" onClick={handleSignOut} className="gap-2">
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Hero Create Section */}
        <Card className="mb-8 border-primary/20 bg-gradient-to-br from-primary/5 via-secondary/5 to-background overflow-hidden">
          <CardContent className="p-8">
            <div className="flex flex-col items-center text-center max-w-2xl mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center mb-4">
                <Sparkles className="w-8 h-8 text-primary-foreground" />
              </div>
              <h1 className="text-2xl md:text-3xl font-bold mb-2">Create Something Amazing</h1>
              <p className="text-muted-foreground mb-6">
                Describe what you want to build and watch Grok AI bring it to life
              </p>
              <div className="flex w-full max-w-lg gap-2">
                <Input
                  value={createInput}
                  onChange={(e) => setCreateInput(e.target.value)}
                  placeholder="A modern portfolio website with animations..."
                  className="flex-1"
                  onKeyDown={(e) => e.key === "Enter" && createProjectWithAI()}
                />
                <Button onClick={createProjectWithAI} className="gap-2 bg-gradient-to-r from-primary to-secondary">
                  <Brain className="w-4 h-4" />
                  Create
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-3">
                Examples: Landing page, Dashboard, E-commerce site, Portfolio, Blog
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <aside className="lg:col-span-1 space-y-4">
            <Card className="border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Settings className="w-5 h-5" />
                  Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="animations" className="flex items-center gap-2 text-sm">
                    <Sparkles className="w-4 h-4 text-secondary" />
                    Animations
                  </Label>
                  <Switch
                    id="animations"
                    checked={profile?.animations_enabled ?? true}
                    onCheckedChange={(checked) => handlePreferenceChange("animations_enabled", checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="sounds" className="flex items-center gap-2 text-sm">
                    <Volume2 className="w-4 h-4 text-secondary" />
                    Sounds
                  </Label>
                  <Switch
                    id="sounds"
                    checked={profile?.sounds_enabled ?? false}
                    onCheckedChange={(checked) => handlePreferenceChange("sounds_enabled", checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2 text-sm">
                    {profile?.theme === "dark" ? (
                      <Moon className="w-4 h-4 text-secondary" />
                    ) : (
                      <Sun className="w-4 h-4 text-secondary" />
                    )}
                    Theme: {profile?.theme || "system"}
                  </Label>
                </div>
              </CardContent>
            </Card>
            <SubscriptionCard />
          </aside>

          {/* Projects Grid */}
          <div className="lg:col-span-3">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-foreground">Your Projects</h2>
                <p className="text-muted-foreground">Click any project to continue building with AI</p>
              </div>
            </div>

            {loadingProjects ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="border-border/50">
                    <div className="aspect-video bg-muted animate-pulse" />
                    <CardHeader>
                      <Skeleton className="h-5 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </CardHeader>
                  </Card>
                ))}
              </div>
            ) : projects.length === 0 ? (
              <Card className="border-border/50 border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Folder className="w-12 h-12 text-muted-foreground/50 mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-1">No projects yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Use the form above to create your first AI-powered project
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {projects.map((project) => (
                  <Card
                    key={project.id}
                    className="border-border/50 hover:border-primary/50 transition-colors group overflow-hidden cursor-pointer"
                    onClick={() => navigate(`/chat/${project.id}`)}
                  >
                    {/* Preview Thumbnail */}
                    <div className="aspect-video bg-muted relative overflow-hidden">
                      {project.html_content ? (
                        <iframe
                          srcDoc={project.html_content}
                          className="w-full h-full pointer-events-none scale-[0.5] origin-top-left"
                          style={{ width: "200%", height: "200%" }}
                          title={project.title}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Sparkles className="w-8 h-8 text-muted-foreground/30" />
                        </div>
                      )}
                      {project.is_published && (
                        <div className="absolute top-2 right-2 bg-green-500/90 text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Globe className="w-3 h-3" />
                          Live
                        </div>
                      )}
                    </div>
                    
                    <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                      <div className="space-y-1 flex-1 min-w-0">
                        <CardTitle className="text-base group-hover:text-primary transition-colors truncate">
                          {project.title}
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Updated {new Date(project.updated_at).toLocaleDateString()}
                        </CardDescription>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem className="gap-2" onClick={(e) => { e.stopPropagation(); navigate(`/chat/${project.id}`); }}>
                            <Pencil className="w-4 h-4" />
                            Edit with AI
                          </DropdownMenuItem>
                          {project.is_published && project.published_url && (
                            <DropdownMenuItem className="gap-2" onClick={(e) => { e.stopPropagation(); window.open(project.published_url!, "_blank"); }}>
                              <ExternalLink className="w-4 h-4" />
                              View Live
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem className="gap-2 text-destructive" onClick={(e) => { e.stopPropagation(); deleteProject(project.id); }}>
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
