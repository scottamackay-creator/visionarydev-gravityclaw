import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import {
  LogOut,
  Plus,
  Settings,
  Folder,
  MoreHorizontal,
  Trash2,
  Eye,
  Moon,
  Sun,
  Volume2,
  Sparkles,
  Shield,
  Brain,
  MessageSquare,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link } from "react-router-dom";
import { TemplateSelector } from "@/components/dashboard/TemplateSelector";
import { SubscriptionCard } from "@/components/dashboard/SubscriptionCard";
import { SubscriptionBadge } from "@/components/ui/subscription-badge";
import { CanvasElement } from "@/components/editor/EditorCanvas";

interface Template {
  id: string;
  name: string;
  description: string | null;
  category: string;
  difficulty: string | null;
  is_featured: boolean | null;
  content: unknown;
}

interface Project {
  id: string;
  title: string;
  description: string | null;
  template_id: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, profile, loading, signOut, updateProfile, isAdmin, subscriptionTier, isLifetime } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [templateSelectorOpen, setTemplateSelectorOpen] = useState(false);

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
      .select("*")
      .order("updated_at", { ascending: false });

    if (!error && data) {
      setProjects(data);
    }
    setLoadingProjects(false);
  };

  const createProjectFromTemplate = async (template: Template | null) => {
    setTemplateSelectorOpen(false);

    const templateContent = template?.content as { elements?: CanvasElement[] } | null;

    const insertData = {
      user_id: user!.id,
      title: template ? template.name : "Untitled Project",
      description: template?.description || "A new project",
      template_id: template?.id || null,
      content: JSON.parse(JSON.stringify(templateContent || { elements: [] })),
    };

    const { data, error } = await supabase
      .from("projects")
      .insert(insertData)
      .select()
      .single();

    if (error) {
      toast({ title: "Error creating project", description: error.message, variant: "destructive" });
    } else {
      setProjects([data, ...projects]);
      toast({ title: "Project created!" });
      navigate(`/editor/${data.id}`);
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
    navigate("/");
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
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar - Settings */}
          <aside className="lg:col-span-1">
            <Card className="sticky top-24 border-border/50">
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

            {/* Subscription Card */}
            <SubscriptionCard />

            {/* AI Builder Quick Access */}
            <Card className="mt-4 border-border/50 bg-gradient-to-br from-primary/10 to-secondary/10">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Brain className="w-5 h-5 text-primary" />
                  Grok AI Builder
                </CardTitle>
                <CardDescription>
                  Build with AI-powered assistance
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild className="w-full gap-2">
                  <Link to="/chat">
                    <MessageSquare className="w-4 h-4" />
                    Open AI Builder
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </aside>

          {/* Main Content - Projects */}
          <div className="lg:col-span-3">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-3xl font-bold text-foreground">Your Projects</h1>
                <p className="text-muted-foreground">Manage and organize your creations</p>
              </div>
              <div className="flex items-center gap-2">
                <Button asChild variant="outline" className="gap-2 border-primary/50 hover:bg-primary/10">
                  <Link to="/chat">
                    <Brain className="w-4 h-4 text-primary" />
                    Build with AI
                  </Link>
                </Button>
                <Button onClick={() => setTemplateSelectorOpen(true)} className="gap-2 bg-primary hover:bg-primary/90">
                  <Plus className="w-4 h-4" />
                  New Project
                </Button>
              </div>
            </div>

            {loadingProjects ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="border-border/50">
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
                    Create your first project to get started
                  </p>
                  <Button onClick={() => setTemplateSelectorOpen(true)} className="gap-2">
                    <Plus className="w-4 h-4" />
                    Create Project
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {projects.map((project) => (
                  <Card
                    key={project.id}
                    className="border-border/50 hover:border-primary/50 transition-colors group"
                  >
                    <CardHeader className="flex flex-row items-start justify-between space-y-0">
                      <div className="space-y-1">
                        <CardTitle className="text-base group-hover:text-primary transition-colors">
                          {project.title}
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Updated {new Date(project.updated_at).toLocaleDateString()}
                        </CardDescription>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            className="gap-2"
                            onClick={() => navigate(`/editor/${project.id}`)}
                          >
                            <Eye className="w-4 h-4" />
                            Open
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="gap-2 text-destructive"
                            onClick={() => deleteProject(project.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </CardHeader>
                    {project.description && (
                      <CardContent>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {project.description}
                        </p>
                      </CardContent>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <TemplateSelector
        open={templateSelectorOpen}
        onOpenChange={setTemplateSelectorOpen}
        onSelectTemplate={createProjectFromTemplate}
      />
    </div>
  );
};

export default Dashboard;
