import { Button } from "@/components/ui/button";
import { Plus, Zap, Search } from "lucide-react";

interface DashboardHeaderProps {
  projectCount: number;
  onCreateProject: () => void;
  onQuickStart: () => void;
}

export function DashboardHeader({ projectCount, onCreateProject, onQuickStart }: DashboardHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Your Projects</h1>
        <p className="text-muted-foreground">
          {projectCount === 0 
            ? "Create your first project to get started"
            : `${projectCount} project${projectCount === 1 ? '' : 's'} • Click any to continue building`
          }
        </p>
      </div>
      
      <div className="flex gap-2">
        <Button 
          onClick={onQuickStart}
          variant="outline"
          className="gap-2"
        >
          <Zap className="w-4 h-4" />
          <span className="hidden sm:inline">Quick Start</span>
        </Button>
        <Button 
          onClick={onCreateProject}
          className="gap-2 bg-gradient-to-r from-primary to-secondary"
        >
          <Plus className="w-4 h-4" />
          New Project
        </Button>
      </div>
    </div>
  );
}
