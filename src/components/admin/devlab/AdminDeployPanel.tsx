import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  Rocket,
  Globe,
  Cloud,
  HardDrive,
  Link,
  Loader2,
  CheckCircle,
  ExternalLink,
  Download,
  RefreshCw,
} from "lucide-react";
import { useR2Deploy } from "@/hooks/useR2Deploy";
import { toast } from "sonner";
import type { AdminProject, DeployTarget } from "@/hooks/useAdminProjects";

interface AdminDeployPanelProps {
  project: AdminProject | null;
  onUpdateProject: (projectId: string, data: Partial<AdminProject>) => Promise<boolean>;
}

const DEPLOY_TARGETS: { value: DeployTarget; label: string; icon: typeof Globe; description: string }[] = [
  {
    value: "r2",
    label: "Cloudflare R2",
    icon: Cloud,
    description: "Fast global CDN hosting",
  },
  {
    value: "supabase_storage",
    label: "Supabase Storage",
    icon: HardDrive,
    description: "Integrated cloud storage",
  },
  {
    value: "self_host",
    label: "Self Host",
    icon: Download,
    description: "Download as ZIP file",
  },
  {
    value: "custom_domain",
    label: "Custom Domain",
    icon: Link,
    description: "Use your own domain",
  },
];

export function AdminDeployPanel({ project, onUpdateProject }: AdminDeployPanelProps) {
  const [deployTarget, setDeployTarget] = useState<DeployTarget>(
    project?.deploy_target || "r2"
  );
  const [customDomain, setCustomDomain] = useState(project?.custom_domain || "");
  const [showDeployDialog, setShowDeployDialog] = useState(false);
  
  const { deploy, isDeploying, lastDeployment } = useR2Deploy();

  if (!project) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-48 text-muted-foreground">
          Select a project to deploy
        </CardContent>
      </Card>
    );
  }

  const handleDeploy = async () => {
    setShowDeployDialog(false);

    if (deployTarget === "self_host") {
      // Download as ZIP
      downloadAsZip();
      return;
    }

    if (deployTarget === "r2" || deployTarget === "supabase_storage") {
      const result = await deploy({
        projectId: project.id,
        html: project.html_content,
        css: project.css_content,
        js: project.js_content,
        title: project.title,
        customDomain: deployTarget === "custom_domain" ? customDomain : undefined,
      });

      if (result.success && result.url) {
        await onUpdateProject(project.id, {
          is_published: true,
          published_url: result.url,
          status: "live",
          deploy_target: deployTarget,
        });
      }
    }

    if (customDomain && deployTarget !== "r2" && deployTarget !== "supabase_storage" && deployTarget !== "self_host") {
      // First deploy to R2, then set up custom domain
      const result = await deploy({
        projectId: project.id,
        html: project.html_content,
        css: project.css_content,
        js: project.js_content,
        title: project.title,
        customDomain,
      });

      if (result.success) {
        await onUpdateProject(project.id, {
          is_published: true,
          published_url: `https://${customDomain}`,
          custom_domain: customDomain,
          status: "live",
          deploy_target: deployTarget,
        });
      }
    }
  };

  const downloadAsZip = () => {
    // Create a simple download of the HTML file
    const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${project.title}</title>
  <style>${project.css_content}</style>
</head>
<body>
  ${project.html_content}
  <script>${project.js_content}</script>
</body>
</html>`;

    const blob = new Blob([fullHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/\s+/g, "-")}.html`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast.success("Project downloaded successfully");
  };

  const targetConfig = DEPLOY_TARGETS.find((t) => t.value === deployTarget);
  const TargetIcon = targetConfig?.icon || Globe;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Rocket className="w-5 h-5" />
            Deploy
          </CardTitle>
          <CardDescription>
            Publish your project to the web
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Current Status */}
          {project.is_published && project.published_url && (
            <div className="flex items-center gap-2 p-3 bg-green-500/10 rounded-lg border border-green-500/20">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <div className="flex-1">
                <p className="text-sm font-medium text-green-600 dark:text-green-400">
                  Published
                </p>
                <a
                  href={project.published_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-muted-foreground hover:underline flex items-center gap-1"
                >
                  {project.published_url}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowDeployDialog(true)}
              >
                <RefreshCw className="w-3 h-3 mr-1" />
                Redeploy
              </Button>
            </div>
          )}

          {/* Deploy Target Selection */}
          <div className="space-y-2">
            <Label>Deploy Target</Label>
            <Select
              value={deployTarget}
              onValueChange={(v) => setDeployTarget(v as DeployTarget)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEPLOY_TARGETS.map((target) => (
                  <SelectItem key={target.value} value={target.value}>
                    <div className="flex items-center gap-2">
                      <target.icon className="w-4 h-4" />
                      <div>
                        <p className="font-medium">{target.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {target.description}
                        </p>
                      </div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Custom Domain Input */}
          {deployTarget === "custom_domain" && (
            <div className="space-y-2">
              <Label htmlFor="custom-domain">Custom Domain</Label>
              <Input
                id="custom-domain"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                placeholder="mysite.com"
              />
              <p className="text-xs text-muted-foreground">
                Configure your DNS to point to our servers
              </p>
            </div>
          )}

          {/* Deploy Button */}
          <Button
            className="w-full"
            onClick={() => setShowDeployDialog(true)}
            disabled={isDeploying}
          >
            {isDeploying ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Deploying...
              </>
            ) : (
              <>
                <TargetIcon className="w-4 h-4 mr-2" />
                Deploy to {targetConfig?.label}
              </>
            )}
          </Button>

          {/* Last Deployment Info */}
          {lastDeployment && (
            <div className="text-xs text-muted-foreground text-center">
              Last deployed: {new Date(lastDeployment.deployedAt || "").toLocaleString()}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Deploy Confirmation Dialog */}
      <AlertDialog open={showDeployDialog} onOpenChange={setShowDeployDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deploy Project</AlertDialogTitle>
            <AlertDialogDescription>
              Are you ready to deploy "{project.title}" to {targetConfig?.label}?
              {project.is_published && " This will replace the current live version."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="p-4 bg-muted rounded-lg">
            <div className="flex items-center gap-3">
              <TargetIcon className="w-8 h-8 text-primary" />
              <div>
                <p className="font-medium">{targetConfig?.label}</p>
                <p className="text-sm text-muted-foreground">
                  {targetConfig?.description}
                </p>
              </div>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeploy}>
              <Rocket className="w-4 h-4 mr-2" />
              Deploy Now
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
