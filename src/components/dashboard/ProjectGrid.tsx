import { useNavigate } from "react-router-dom";
import { ProjectCardNew } from "./ProjectCardNew";
import { EmptyDashboard } from "./EmptyDashboard";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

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

interface ProjectGridProps {
  projects: Project[];
  loading: boolean;
  onCreateProject: () => void;
  onDeleteProject: (id: string) => void;
}

export function ProjectGrid({ projects, loading, onCreateProject, onDeleteProject }: ProjectGridProps) {
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="border-border/50 overflow-hidden">
            <div className="aspect-video bg-muted animate-pulse" />
            <div className="p-4 space-y-2">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (projects.length === 0) {
    return <EmptyDashboard onCreateProject={onCreateProject} />;
  }

  return (
    <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {projects.map((project) => (
        <ProjectCardNew
          key={project.id}
          project={project}
          onClick={() => navigate(`/chat/${project.id}`)}
          onDelete={() => onDeleteProject(project.id)}
        />
      ))}
    </div>
  );
}
