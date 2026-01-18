import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  MoreHorizontal, 
  Trash2, 
  ExternalLink, 
  Globe, 
  Sparkles,
  Pencil,
  Eye
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ShowcaseBadge } from "@/components/showcase/ShowcaseBadge";
import { formatDistanceToNow } from "date-fns";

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

interface ProjectCardNewProps {
  project: Project;
  onClick: () => void;
  onDelete: () => void;
}

export function ProjectCardNew({ project, onClick, onDelete }: ProjectCardNewProps) {
  const handleMenuClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <Card
      className="group border-border/50 hover:border-primary/50 transition-all overflow-hidden cursor-pointer hover:shadow-lg"
      onClick={onClick}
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
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50">
            <Sparkles className="w-12 h-12 text-muted-foreground/30" />
          </div>
        )}
        
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <Button size="sm" variant="secondary" className="gap-1.5">
            <Pencil className="w-3.5 h-3.5" />
            Edit
          </Button>
          <Button size="sm" variant="outline" className="gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            Preview
          </Button>
        </div>

        {/* Status badges */}
        <div className="absolute top-2 right-2 flex items-center gap-1.5">
          {project.showcase_tier && (
            <ShowcaseBadge tier={project.showcase_tier as any} size="sm" />
          )}
          {project.is_published && (
            <Badge variant="secondary" className="bg-green-500/90 text-white text-xs gap-1">
              <Globe className="w-3 h-3" />
              Live
            </Badge>
          )}
        </div>
      </div>

      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-foreground truncate">{project.title}</h3>
            <p className="text-sm text-muted-foreground">
              {formatDistanceToNow(new Date(project.updated_at), { addSuffix: true })}
            </p>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={handleMenuClick}>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-popover">
              {project.is_published && project.published_url && (
                <DropdownMenuItem 
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(project.published_url!, '_blank');
                  }}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  View Live Site
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}
