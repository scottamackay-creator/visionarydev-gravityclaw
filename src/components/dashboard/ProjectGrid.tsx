import { ProjectCardNew } from "./ProjectCardNew";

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
  onProjectClick: (projectId: string) => void;
  onDeleteProject: (id: string) => void;
}

export function ProjectGrid({ projects, onProjectClick, onDeleteProject }: ProjectGridProps) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {projects.map((project) => (
        <ProjectCardNew
          key={project.id}
          project={project}
          onClick={() => onProjectClick(project.id)}
          onDelete={() => onDeleteProject(project.id)}
        />
      ))}
    </div>
  );
}
