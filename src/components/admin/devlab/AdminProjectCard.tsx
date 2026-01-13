import { useState } from "react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  MoreVertical,
  Pencil,
  Copy,
  Trash2,
  ExternalLink,
  Globe,
  Code,
  Beaker,
  LayoutTemplate,
  Megaphone,
  Activity,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import type { AdminProject, AdminProjectType, AdminProjectStatus } from "@/hooks/useAdminProjects";

interface AdminProjectCardProps {
  project: AdminProject;
  onEdit: (project: AdminProject) => void;
  onDuplicate: (projectId: string) => void;
  onDelete: (projectId: string) => void;
  onPublish?: (project: AdminProject) => void;
}

const TYPE_CONFIG: Record<AdminProjectType, { icon: typeof Globe; label: string; color: string }> = {
  site: { icon: Globe, label: "Site", color: "bg-blue-500" },
  component: { icon: Code, label: "Component", color: "bg-purple-500" },
  experiment: { icon: Beaker, label: "Experiment", color: "bg-amber-500" },
  template: { icon: LayoutTemplate, label: "Template", color: "bg-green-500" },
  campaign: { icon: Megaphone, label: "Campaign", color: "bg-rose-500" },
};

const STATUS_CONFIG: Record<AdminProjectStatus, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  draft: { label: "Draft", variant: "secondary" },
  building: { label: "Building", variant: "outline" },
  review: { label: "Review", variant: "default" },
  live: { label: "Live", variant: "default" },
  archived: { label: "Archived", variant: "destructive" },
};

export function AdminProjectCard({
  project,
  onEdit,
  onDuplicate,
  onDelete,
  onPublish,
}: AdminProjectCardProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const typeConfig = TYPE_CONFIG[project.project_type];
  const statusConfig = STATUS_CONFIG[project.status];
  const TypeIcon = typeConfig.icon;

  const handleDelete = () => {
    onDelete(project.id);
    setShowDeleteDialog(false);
  };

  return (
    <>
      <Card className="group hover:shadow-lg transition-all duration-200 overflow-hidden">
        {/* Preview Thumbnail */}
        <div className="relative h-40 bg-gradient-to-br from-muted to-muted/50 overflow-hidden">
          {project.thumbnail_url ? (
            <img
              src={project.thumbnail_url}
              alt={project.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `${typeConfig.color}20` }}
              >
                <TypeIcon
                  className="w-8 h-8"
                  style={{ color: typeConfig.color.replace("bg-", "").replace("-500", "") }}
                />
              </div>
            </div>
          )}

          {/* Overlay on hover */}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => onEdit(project)}>
              <Pencil className="w-4 h-4 mr-1" />
              Edit
            </Button>
            {project.published_url && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => window.open(project.published_url!, "_blank")}
              >
                <ExternalLink className="w-4 h-4" />
              </Button>
            )}
          </div>

          {/* Status Badge */}
          <Badge
            variant={statusConfig.variant}
            className="absolute top-2 right-2 text-xs"
          >
            {statusConfig.label}
          </Badge>

          {/* Type Badge */}
          <div
            className={cn(
              "absolute top-2 left-2 text-xs text-white px-2 py-1 rounded-full flex items-center gap-1",
              typeConfig.color
            )}
          >
            <TypeIcon className="w-3 h-3" />
            {typeConfig.label}
          </div>
        </div>

        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold truncate">{project.title}</h3>
              {project.description && (
                <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                  {project.description}
                </p>
              )}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="shrink-0">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onEdit(project)}>
                  <Pencil className="w-4 h-4 mr-2" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDuplicate(project.id)}>
                  <Copy className="w-4 h-4 mr-2" />
                  Duplicate
                </DropdownMenuItem>
                {onPublish && (
                  <DropdownMenuItem onClick={() => onPublish(project)}>
                    <Globe className="w-4 h-4 mr-2" />
                    Publish
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive"
                  onClick={() => setShowDeleteDialog(true)}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>

        <CardContent className="pb-2">
          {/* Health Score */}
          <div className="flex items-center gap-2 text-sm">
            <Activity className="w-4 h-4 text-muted-foreground" />
            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all",
                  project.health_score >= 80
                    ? "bg-green-500"
                    : project.health_score >= 50
                    ? "bg-amber-500"
                    : "bg-red-500"
                )}
                style={{ width: `${project.health_score}%` }}
              />
            </div>
            <span className="text-muted-foreground">{project.health_score}%</span>
          </div>
        </CardContent>

        <CardFooter className="text-xs text-muted-foreground pt-2 border-t">
          Updated {formatDistanceToNow(new Date(project.updated_at), { addSuffix: true })}
        </CardFooter>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Project</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{project.title}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
