import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Plus,
  Search,
  Globe,
  Code,
  Beaker,
  LayoutTemplate,
  Megaphone,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AdminProject, AdminProjectType } from "@/hooks/useAdminProjects";

interface AdminProjectListProps {
  projects: AdminProject[];
  selectedProject: AdminProject | null;
  onSelect: (project: AdminProject) => void;
  onCreate: (data: { title: string; description?: string; project_type?: AdminProjectType }) => Promise<AdminProject | null>;
  loading?: boolean;
}

const PROJECT_TYPES: { value: AdminProjectType; label: string; icon: typeof Globe }[] = [
  { value: "site", label: "Website", icon: Globe },
  { value: "component", label: "Component", icon: Code },
  { value: "experiment", label: "Experiment", icon: Beaker },
  { value: "template", label: "Template", icon: LayoutTemplate },
  { value: "campaign", label: "Campaign", icon: Megaphone },
];

export function AdminProjectList({
  projects,
  selectedProject,
  onSelect,
  onCreate,
  loading,
}: AdminProjectListProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newType, setNewType] = useState<AdminProjectType>("site");
  const [creating, setCreating] = useState(false);

  const filteredProjects = projects.filter((project) => {
    const matchesSearch =
      project.title.toLowerCase().includes(search.toLowerCase()) ||
      project.description?.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "all" || project.project_type === typeFilter;
    return matchesSearch && matchesType;
  });

  const handleCreate = async () => {
    if (!newTitle.trim()) return;

    setCreating(true);
    const result = await onCreate({
      title: newTitle,
      description: newDescription || undefined,
      project_type: newType,
    });

    if (result) {
      setShowCreateDialog(false);
      setNewTitle("");
      setNewDescription("");
      setNewType("site");
      onSelect(result);
    }
    setCreating(false);
  };

  const getTypeIcon = (type: AdminProjectType) => {
    const config = PROJECT_TYPES.find((t) => t.value === type);
    return config?.icon || Globe;
  };

  return (
    <div className="flex flex-col h-full bg-card rounded-lg border">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Projects</h3>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="w-4 h-4 mr-1" />
                New
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Project</DialogTitle>
                <DialogDescription>
                  Start a new project in your admin dev lab.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Project Title</Label>
                  <Input
                    id="title"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="My Awesome Project"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description (optional)</Label>
                  <Textarea
                    id="description"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="What are you building?"
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Project Type</Label>
                  <div className="grid grid-cols-5 gap-2">
                    {PROJECT_TYPES.map((type) => (
                      <button
                        key={type.value}
                        onClick={() => setNewType(type.value)}
                        className={cn(
                          "flex flex-col items-center gap-1 p-3 rounded-lg border transition-all",
                          newType === type.value
                            ? "border-primary bg-primary/10"
                            : "border-border hover:border-primary/50"
                        )}
                      >
                        <type.icon className="w-5 h-5" />
                        <span className="text-xs">{type.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreate} disabled={!newTitle.trim() || creating}>
                  {creating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Create Project
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="relative mb-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="pl-9"
          />
        </div>

        {/* Type Filter */}
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {PROJECT_TYPES.map((type) => (
              <SelectItem key={type.value} value={type.value}>
                <div className="flex items-center gap-2">
                  <type.icon className="w-4 h-4" />
                  {type.label}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Project List */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">No projects found</p>
            </div>
          ) : (
            filteredProjects.map((project) => {
              const TypeIcon = getTypeIcon(project.project_type);
              const isSelected = selectedProject?.id === project.id;

              return (
                <button
                  key={project.id}
                  onClick={() => onSelect(project)}
                  className={cn(
                    "w-full flex items-start gap-3 p-3 rounded-lg text-left transition-all",
                    isSelected
                      ? "bg-primary/10 border border-primary/30"
                      : "hover:bg-muted border border-transparent"
                  )}
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded flex items-center justify-center shrink-0",
                      isSelected ? "bg-primary text-primary-foreground" : "bg-muted"
                    )}
                  >
                    <TypeIcon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm truncate">{project.title}</span>
                      {project.is_published && (
                        <Badge variant="secondary" className="text-xs shrink-0">
                          Live
                        </Badge>
                      )}
                    </div>
                    {project.description && (
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {project.description}
                      </p>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </ScrollArea>

      {/* Footer Stats */}
      <div className="p-3 border-t text-xs text-muted-foreground">
        {filteredProjects.length} project{filteredProjects.length !== 1 ? "s" : ""}
        {typeFilter !== "all" && ` (${typeFilter})`}
      </div>
    </div>
  );
}
