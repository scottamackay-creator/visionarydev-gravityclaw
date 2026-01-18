import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useSkillLevel } from "@/hooks/useSkillLevel";
import { toast } from "sonner";
import { AppLayout } from "@/layouts/AppLayout";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { ProjectGrid } from "@/components/dashboard/ProjectGrid";
import { EmptyDashboard } from "@/components/dashboard/EmptyDashboard";
import { GamificationModal } from "@/components/modals/GamificationModal";
import { CreateProjectModal } from "@/components/dashboard/CreateProjectModal";
import { QuickStartFlow } from "@/components/dashboard/QuickStartFlow";
import { OnboardingModal } from "@/components/onboarding/OnboardingModal";
import { StartNewProject } from "@/components/dashboard/StartNewProject";
import { MobileNav } from "@/components/shell/MobileNav";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardHeader } from "@/components/ui/card";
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
  const { user, loading } = useAuth();
  const { skillLevel, setSkillLevel } = useSkillLevel();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showQuickStart, setShowQuickStart] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showGamification, setShowGamification] = useState(false);
  const [currentSkillMode, setCurrentSkillMode] = useState<SkillMode>(skillLevel);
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
    setCurrentSkillMode(mode);
    await setSkillLevel(mode);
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

  const handleProjectClick = (projectId: string) => {
    navigate(`/chat/${projectId}`);
  };

  const handleQuickStartClose = () => {
    setShowQuickStart(false);
  };

  const handleQuickStartProjectCreated = (projectId: string) => {
    setShowQuickStart(false);
    navigate(`/chat/${projectId}`);
  };

  const handleOnboardingComplete = (skillMode: string) => {
    handleSkillModeChange(skillMode as SkillMode);
    setShowOnboarding(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <AppLayout>
      <div className="container mx-auto px-4 py-6 pb-24 md:pb-6">
        {/* Dashboard Header */}
        <DashboardHeader 
          onNewProject={() => setShowCreateModal(true)}
          onQuickStart={() => setShowQuickStart(true)}
          onOpenGamification={() => setShowGamification(true)}
        />
        
        {/* Quick Project Input */}
        <div className="mb-8 max-w-3xl mx-auto">
          <StartNewProject />
        </div>

        {/* Projects Section */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Your Projects</h2>
              <p className="text-sm text-muted-foreground">
                Click any project to continue building with AI
              </p>
            </div>
          </div>

          {loadingProjects ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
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
            <EmptyDashboard onCreateProject={() => setShowCreateModal(true)} />
          ) : (
            <ProjectGrid 
              projects={projects}
              onProjectClick={handleProjectClick}
              onDeleteProject={deleteProject}
            />
          )}
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileNav />

      {/* Modals */}
      <CreateProjectModal 
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
      />
      
      {showQuickStart && (
        <QuickStartFlow
          onClose={handleQuickStartClose}
          onProjectCreated={handleQuickStartProjectCreated}
        />
      )}
      
      <OnboardingModal 
        open={showOnboarding}
        onOpenChange={setShowOnboarding}
        onComplete={handleOnboardingComplete}
      />
      
      <GamificationModal
        open={showGamification}
        onOpenChange={setShowGamification}
      />
    </AppLayout>
  );
};

export default Dashboard;
