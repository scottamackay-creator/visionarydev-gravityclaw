import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useSkillLevel } from "@/hooks/useSkillLevel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  LogOut,
  Folder,
  MoreHorizontal,
  Trash2,
  Sparkles,
  Shield,
  Globe,
  ExternalLink,
  Pencil,
  Plus,
  Zap,
  Crown,
  Store,
  Puzzle,
  Users,
  Monitor,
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
import { StartNewProject } from "@/components/dashboard/StartNewProject";
import { HelpChat } from "@/components/dashboard/HelpChat";
import { ThemeGallery } from "@/components/dashboard/ThemeGallery";
import { CreateProjectModal } from "@/components/dashboard/CreateProjectModal";
import { SkillBasedDashboard } from "@/components/dashboard/SkillBasedDashboard";
import { SkillModeSelector } from "@/components/chat/SkillModeSelector";
import { GrowthSuggestions } from "@/components/dashboard/GrowthSuggestions";
import { LevelTransition } from "@/components/dashboard/LevelTransition";
import { QuickStartFlow } from "@/components/dashboard/QuickStartFlow";
import { XPProgressBar } from "@/components/dashboard/XPProgressBar";
import { DailyChallenge } from "@/components/dashboard/DailyChallenge";
import { AchievementsPanel } from "@/components/dashboard/AchievementsPanel";
import { OnboardingModal } from "@/components/onboarding/OnboardingModal";
import { CreditDisplay } from "@/components/credits/CreditDisplay";
import { QuickTopUpButton } from "@/components/credits/QuickTopUpButton";
import { ReferralWidget } from "@/components/referrals/ReferralWidget";
import { ComplianceWidget } from "@/components/dashboard/ComplianceWidget";
import { Footer } from "@/components/Footer";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { AdminOnly } from "@/components/auth/AdminOnly";
import { useSessionTracker } from "@/hooks/useSessionTracker";
import { ShowcaseBadge } from "@/components/showcase/ShowcaseBadge";
import { ShowcaseToggle } from "@/components/showcase/ShowcaseToggle";
import type { SkillMode } from "@/data/tutorialContent";

interface Project {
  id: string;
  title: string;
  description: string | null;
  html_content: string | null;
  is_published: boolean;
  published_url: string | null;
  created_at: string;
  updated_at: string;
  showcase_enabled?: boolean;
  showcase_tier?: string;
  last_review_score?: number;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, profile, loading, signOut, subscriptionTier, isLifetime } = useAuth();
  const { skillLevel, setSkillLevel } = useSkillLevel();
  const { sessionCount } = useSessionTracker();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showQuickStart, setShowQuickStart] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [currentSkillMode, setCurrentSkillMode] = useState<SkillMode>(skillLevel);
  const [previousSkillMode, setPreviousSkillMode] = useState<SkillMode | undefined>(undefined);
  const isFirstLoad = useRef(true);
  const onboardingChecked = useRef(false);

  // Sync skill mode with loaded skill level
  useEffect(() => {
    if (isFirstLoad.current) {
      setCurrentSkillMode(skillLevel);
      isFirstLoad.current = false;
    } else if (skillLevel !== currentSkillMode) {
      setCurrentSkillMode(skillLevel);
    }
  }, [skillLevel]);

  const handleSkillModeChange = async (mode: SkillMode) => {
    setPreviousSkillMode(currentSkillMode);
    setCurrentSkillMode(mode);
    await setSkillLevel(mode);
    
    // Clear previous after animation completes
    setTimeout(() => {
      setPreviousSkillMode(undefined);
    }, 1500);
  };

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  // Check if user needs onboarding
  useEffect(() => {
    const checkOnboarding = async () => {
      if (!user || onboardingChecked.current) return;
      onboardingChecked.current = true;
      
      const { data: userProfile } = await supabase
        .from("profiles")
        .select("skill_level, projects_completed")
        .eq("user_id", user.id)
        .single();
      
      // Show onboarding if no skill level set and no projects completed
      if (userProfile && !userProfile.skill_level && (userProfile.projects_completed || 0) === 0) {
        setShowOnboarding(true);
      }
    };
    
    checkOnboarding();
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchProjects();
    }
  }, [user]);

  const fetchProjects = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from("projects")
      .select("id, title, description, html_content, is_published, published_url, created_at, updated_at, showcase_enabled, showcase_tier, last_review_score")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });

    if (!error && data) {
      // Cast to Project[] since the showcase columns may not be in types yet
      setProjects(data as unknown as Project[]);
    }
    setLoadingProjects(false);
  };

  const deleteProject = async (id: string) => {
    const { error } = await supabase.from("projects").delete().eq("id", id);

    if (error) {
      toast.error("Error deleting project", { description: error.message });
    } else {
      setProjects(projects.filter((p) => p.id !== id));
      toast.success("Project deleted");
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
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
      {/* Header - Mobile optimized */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-3 sm:px-4 h-14 sm:h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">V</span>
            </div>
            <span className="font-bold text-base sm:text-lg text-foreground hidden sm:inline">VisionaryDev.Pro</span>
          </Link>

            <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto scrollbar-hide flex-1 justify-end">
              {/* XP Progress Bar */}
              <div className="shrink-0 hidden sm:flex">
                <XPProgressBar compact />
              </div>
              
              {/* Credit Display */}
              <div className="shrink-0">
                <CreditDisplay compact />
              </div>
              
              {/* Quick Top-Up Button */}
              <div className="shrink-0">
                <QuickTopUpButton />
              </div>
              
              {/* Referral Widget */}
              <div className="shrink-0">
                <ReferralWidget />
              </div>
              
              {/* Quick Links */}
              <Button variant="ghost" size="sm" asChild className="hidden md:flex gap-1 shrink-0">
                <Link to="/marketplace">
                  <Store className="w-4 h-4" />
                  <span className="hidden lg:inline">Templates</span>
                </Link>
              </Button>
              <Button variant="ghost" size="sm" asChild className="hidden md:flex gap-1 shrink-0">
                <Link to="/plugins">
                  <Puzzle className="w-4 h-4" />
                  <span className="hidden lg:inline">Plugins</span>
                </Link>
              </Button>
              <Button variant="ghost" size="sm" asChild className="hidden md:flex gap-1 shrink-0">
                <Link to="/affiliates">
                  <Users className="w-4 h-4" />
                  <span className="hidden lg:inline">Affiliates</span>
                </Link>
              </Button>
              
              {/* Language Switcher */}
              <div className="shrink-0">
                <LanguageSwitcher />
              </div>
              
              {/* Upgrade Button */}
              <Button variant="outline" size="sm" asChild className="hidden sm:flex gap-1 shrink-0">
                <Link to="/pricing">
                  <Crown className="w-4 h-4" />
                  <span className="hidden md:inline">Upgrade</span>
                </Link>
              </Button>
              
              <AdminOnly>
                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="outline" size="sm" asChild className="gap-1.5" title="Admin Panel">
                    <Link to="/admin">
                      <Shield className="w-4 h-4" />
                      <span className="hidden md:inline">Admin</span>
                    </Link>
                  </Button>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-1 rounded-md">
                    <Monitor className="w-3 h-3" />
                    <span>{sessionCount}/4</span>
                  </div>
                </div>
              </AdminOnly>
              
              <div className="flex items-center gap-2 shrink-0">
                <SubscriptionBadge tier={subscriptionTier} isLifetime={isLifetime} size="sm" />
                <span className="text-sm text-muted-foreground hidden md:block truncate max-w-[150px]">
                  {profile?.display_name || user?.email}
                </span>
              </div>
              
              <Button variant="outline" size="icon" onClick={handleSignOut} className="h-10 w-10 shrink-0">
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
        {/* Start New Project Section */}
        <div className="mb-6 sm:mb-8">
          <div className="max-w-3xl mx-auto">
            <StartNewProject />
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-4 sm:gap-8">
          {/* Sidebar - collapses on mobile */}
          <aside className="lg:col-span-1 space-y-4 order-2 lg:order-1">
            {/* Level Transition Display */}
            <div className="flex justify-center mb-2">
              <LevelTransition 
                currentLevel={currentSkillMode}
                previousLevel={previousSkillMode}
              />
            </div>

            {/* Skill Level Selector */}
            <Card className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Sparkles className="w-5 h-5 text-primary" />
                  Experience Level
                </CardTitle>
                <CardDescription>Choose how you want to work</CardDescription>
              </CardHeader>
              <CardContent>
                <SkillModeSelector 
                  selected={currentSkillMode}
                  onSelect={handleSkillModeChange}
                  className="flex-wrap justify-start"
                />
              </CardContent>
            </Card>

            {/* Compliance Status - Agent Lex */}
            <ComplianceWidget compact />

            {/* Daily Challenges */}
            <DailyChallenge compact />

            {/* Achievements */}
            <AchievementsPanel compact />

            {/* Growth Suggestions */}
            <GrowthSuggestions compact maxItems={3} />

            {/* Help & Support */}
            <HelpChat />

            {/* Themes Gallery */}
            <ThemeGallery />

            {/* Skill-Based Dashboard */}
            <SkillBasedDashboard
              skillMode={currentSkillMode}
              projectCount={projects.length}
            />

            <SubscriptionCard />
          </aside>

          {/* Projects Grid */}
          <div className="lg:col-span-3 order-1 lg:order-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">Your Projects</h2>
                <p className="text-sm text-muted-foreground hidden sm:block">Click any project to continue building with AI</p>
              </div>
              <div className="flex gap-2 w-full sm:w-auto">
                <Button 
                  onClick={() => setShowQuickStart(true)}
                  variant="outline"
                  className="gap-2 flex-1 sm:flex-none touch-manipulation"
                >
                  <Zap className="w-4 h-4" />
                  Quick Start
                </Button>
                <Button 
                  onClick={() => setShowCreateModal(true)}
                  className="gap-2 flex-1 sm:flex-none bg-gradient-to-r from-primary to-secondary touch-manipulation"
                >
                  <Plus className="w-4 h-4" />
                  New Project
                </Button>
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
              <Card className="border-border/50 border-dashed relative overflow-hidden">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Folder className="w-12 h-12 text-muted-foreground/50 mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-1">No projects yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Use the form above to create your first AI-powered project
                  </p>
                  <Button 
                    onClick={() => setShowCreateModal(true)}
                    className="gap-2 bg-gradient-to-r from-primary to-secondary animate-pulse"
                  >
                    <Plus className="w-4 h-4" />
                    Create Your First Project
                  </Button>
                  <Link to="/tutorials" className="mt-4 text-sm text-muted-foreground hover:text-primary flex items-center gap-1.5">
                    <Zap className="w-4 h-4" />
                    Watch our 5-minute tutorial
                  </Link>
                </CardContent>
                {/* First-time highlight glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-secondary/5 to-primary/5 animate-pulse pointer-events-none" />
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
                      {/* Status badges */}
                      <div className="absolute top-2 right-2 flex items-center gap-1.5">
                        {project.showcase_tier && (
                          <ShowcaseBadge tier={project.showcase_tier as any} size="sm" />
                        )}
                        {project.is_published && (
                          <div className="bg-green-500/90 text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Globe className="w-3 h-3" />
                            Live
                          </div>
                        )}
                      </div>
                      {/* Showcase Toggle for eligible projects */}
                      {project.last_review_score && project.last_review_score >= 80 && (
                        <div className="absolute bottom-2 left-2" onClick={(e) => e.stopPropagation()}>
                          <ShowcaseToggle
                            projectId={project.id}
                            projectTitle={project.title}
                            score={project.last_review_score}
                            onToggle={(enabled) => {
                              setProjects(prev => prev.map(p => 
                                p.id === project.id ? { ...p, showcase_enabled: enabled } : p
                              ));
                            }}
                          />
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

      {/* Create Project Modal */}
      <CreateProjectModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onProjectCreated={fetchProjects}
      />

      {/* Quick Start Flow */}
      {showQuickStart && (
        <QuickStartFlow
          onClose={() => setShowQuickStart(false)}
          onProjectCreated={() => {
            setShowQuickStart(false);
            fetchProjects();
          }}
        />
      )}

      {/* Onboarding Modal */}
      <OnboardingModal
        open={showOnboarding}
        onOpenChange={setShowOnboarding}
        onComplete={(selectedSkill) => {
          handleSkillModeChange(selectedSkill as SkillMode);
          toast.success("Welcome to VisionaryDev.Pro! 🎉", {
            description: "You earned 50 XP! Start your first project now.",
          });
        }}
      />
      
      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Dashboard;
