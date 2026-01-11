import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProjectSecretsPanel } from "./ProjectSecretsPanel";
import { 
  Key, 
  Settings, 
  Globe,
  GitBranch,
  Users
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
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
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
          <TabsList className="grid w-full grid-cols-4 shrink-0">
            <TabsTrigger value="secrets" className="gap-1.5 text-xs">
              <Key className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Secrets</span>
            </TabsTrigger>
            <TabsTrigger value="domains" className="gap-1.5 text-xs" disabled>
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Domains</span>
            </TabsTrigger>
            <TabsTrigger value="github" className="gap-1.5 text-xs" disabled>
              <GitBranch className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">GitHub</span>
            </TabsTrigger>
            <TabsTrigger value="team" className="gap-1.5 text-xs" disabled>
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Team</span>
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 min-h-0 overflow-auto">
            <TabsContent value="secrets" className="h-full m-0 mt-4">
              <ProjectSecretsPanel projectId={projectId} />
            </TabsContent>

            <TabsContent value="domains" className="h-full m-0 mt-4">
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                <div className="text-center">
                  <Globe className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="font-medium">Custom Domains</p>
                  <p className="text-sm mt-1">Coming soon</p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="github" className="h-full m-0 mt-4">
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                <div className="text-center">
                  <GitBranch className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="font-medium">GitHub Integration</p>
                  <p className="text-sm mt-1">Coming soon</p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="team" className="h-full m-0 mt-4">
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                <div className="text-center">
                  <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="font-medium">Team Collaboration</p>
                  <p className="text-sm mt-1">Coming soon</p>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
