import { Button } from "@/components/ui/button";
import { Plus, Zap, Trophy } from "lucide-react";

interface DashboardHeaderProps {
  onNewProject: () => void;
  onQuickStart: () => void;
  onOpenGamification?: () => void;
}

export function DashboardHeader({ onNewProject, onQuickStart, onOpenGamification }: DashboardHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back! What will you build today?
        </p>
      </div>
      
      <div className="flex gap-2">
        {onOpenGamification && (
          <Button 
            onClick={onOpenGamification}
            variant="ghost"
            size="icon"
            className="hidden sm:flex"
          >
            <Trophy className="w-4 h-4" />
          </Button>
        )}
        <Button 
          onClick={onQuickStart}
          variant="outline"
          className="gap-2"
        >
          <Zap className="w-4 h-4" />
          <span className="hidden sm:inline">Quick Start</span>
        </Button>
        <Button 
          onClick={onNewProject}
          className="gap-2 bg-gradient-to-r from-primary to-secondary"
        >
          <Plus className="w-4 h-4" />
          New Project
        </Button>
      </div>
    </div>
  );
}
