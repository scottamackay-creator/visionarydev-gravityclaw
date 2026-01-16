import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProjectSecretsPanel } from "./ProjectSecretsPanel";
import { DomainsPanel } from "./DomainsPanel";
import { SiteNamePanel } from "./SiteNamePanel";
import { GitHubPanel } from "./GitHubPanel";
import { TeamPanel } from "./TeamPanel";
import { BrandingPanel } from "./BrandingPanel";
import { AnalyticsDashboard } from "@/components/dashboard/AnalyticsDashboard";
import { 
  Key, 
  Settings, 
  Globe,
  GitBranch,
  Users,
  BarChart3,
  Palette,
} from "lucide-react";

interface ProjectSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string | null;
  projectTitle?: string;
}

export function ProjectSettingsDialog({ 
  open, 
  onOpenChange, 
  projectId,
  projectTitle 
}: ProjectSettingsDialogProps) {
  const [activeTab, setActiveTab] = useState("secrets");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Project Settings
            {projectTitle && (
              <span className="text-muted-foreground font-normal">— {projectTitle}</span>
            )}
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
          <TabsList className="flex w-full overflow-x-auto scrollbar-hide gap-1 shrink-0">
            <TabsTrigger value="secrets" className="gap-1.5 text-xs shrink-0">
              <Key className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Secrets</span>
            </TabsTrigger>
            <TabsTrigger value="domains" className="gap-1.5 text-xs shrink-0">
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Domains</span>
            </TabsTrigger>
            <TabsTrigger value="github" className="gap-1.5 text-xs shrink-0">
              <GitBranch className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">GitHub</span>
            </TabsTrigger>
            <TabsTrigger value="team" className="gap-1.5 text-xs shrink-0">
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Team</span>
            </TabsTrigger>
            <TabsTrigger value="branding" className="gap-1.5 text-xs shrink-0">
              <Palette className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Branding</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-1.5 text-xs shrink-0">
              <BarChart3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Analytics</span>
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 min-h-0 overflow-auto">
            <TabsContent value="secrets" className="h-full m-0 mt-4">
              <ProjectSecretsPanel projectId={projectId} />
            </TabsContent>

            <TabsContent value="domains" className="h-full m-0 mt-4 space-y-4">
              <SiteNamePanel projectId={projectId} projectTitle={projectTitle} />
              <DomainsPanel projectId={projectId} />
            </TabsContent>

            <TabsContent value="github" className="h-full m-0 mt-4">
              <GitHubPanel projectId={projectId} />
            </TabsContent>

            <TabsContent value="team" className="h-full m-0 mt-4">
              <TeamPanel projectId={projectId} />
            </TabsContent>

            <TabsContent value="branding" className="h-full m-0 mt-4">
              <BrandingPanel projectId={projectId} />
            </TabsContent>

            <TabsContent value="analytics" className="h-full m-0 mt-4">
              <AnalyticsDashboard projectId={projectId || undefined} />
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
