import { useState } from "react";
import { useGitHubConnection } from "@/hooks/useGitHubConnection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  GitBranch, 
  RefreshCw, 
  Unlink, 
  ExternalLink, 
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface GitHubPanelProps {
  projectId: string | null;
}

export function GitHubPanel({ projectId }: GitHubPanelProps) {
  const {
    connection,
    loading,
    syncing,
    connectRepo,
    disconnectRepo,
    syncRepo,
    updateAutoSync,
  } = useGitHubConnection(projectId);

  const [repoOwner, setRepoOwner] = useState("");
  const [repoName, setRepoName] = useState("");
  const [branch, setBranch] = useState("main");

  const handleConnect = async () => {
    if (!repoOwner.trim() || !repoName.trim()) return;
    await connectRepo(repoOwner.trim(), repoName.trim(), branch.trim() || "main");
    setRepoOwner("");
    setRepoName("");
    setBranch("main");
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "synced":
        return <Badge variant="default" className="gap-1"><CheckCircle className="w-3 h-3" /> Synced</Badge>;
      case "syncing":
        return <Badge variant="secondary" className="gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Syncing</Badge>;
      case "error":
        return <Badge variant="destructive" className="gap-1"><AlertCircle className="w-3 h-3" /> Error</Badge>;
      default:
        return <Badge variant="outline" className="gap-1">Connected</Badge>;
    }
  };

  if (loading && !connection) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (connection) {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-primary" />
                <CardTitle className="text-lg">Connected Repository</CardTitle>
              </div>
              {getStatusBadge(connection.sync_status)}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">
                  {connection.repo_owner}/{connection.repo_name}
                </p>
                <p className="text-sm text-muted-foreground">
                  Branch: {connection.branch}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="gap-1"
                onClick={() => window.open(`https://github.com/${connection.repo_owner}/${connection.repo_name}`, "_blank")}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                View
              </Button>
            </div>

            {connection.last_sync_at && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="w-4 h-4" />
                Last synced {formatDistanceToNow(new Date(connection.last_sync_at))} ago
              </div>
            )}

            <div className="flex items-center justify-between py-2 border-t border-border">
              <div className="space-y-0.5">
                <Label htmlFor="auto-sync">Auto-sync</Label>
                <p className="text-xs text-muted-foreground">
                  Automatically sync changes from GitHub
                </p>
              </div>
              <Switch
                id="auto-sync"
                checked={connection.auto_sync}
                onCheckedChange={updateAutoSync}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1 gap-1.5"
                onClick={syncRepo}
                disabled={syncing}
              >
                {syncing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                Sync Now
              </Button>
              <Button
                variant="destructive"
                className="gap-1.5"
                onClick={disconnectRepo}
                disabled={loading}
              >
                <Unlink className="w-4 h-4" />
                Disconnect
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="w-5 h-5" />
            Connect GitHub Repository
          </CardTitle>
          <CardDescription>
            Sync your project with a GitHub repository for version control
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3">
            <div className="space-y-2">
              <Label htmlFor="owner">Repository Owner</Label>
              <Input
                id="owner"
                placeholder="username or organization"
                value={repoOwner}
                onChange={(e) => setRepoOwner(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="repo">Repository Name</Label>
              <Input
                id="repo"
                placeholder="my-project"
                value={repoName}
                onChange={(e) => setRepoName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="branch">Branch</Label>
              <Input
                id="branch"
                placeholder="main"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
              />
            </div>
          </div>

          <Button
            className="w-full gap-2"
            onClick={handleConnect}
            disabled={loading || !repoOwner.trim() || !repoName.trim()}
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <GitBranch className="w-4 h-4" />
            )}
            Connect Repository
          </Button>

          <p className="text-xs text-muted-foreground text-center">
            Connecting will enable two-way sync between your project and GitHub
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
