import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Key, 
  Plus, 
  Trash2, 
  Eye, 
  EyeOff, 
  Copy, 
  Check,
  Settings,
  Lock,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface ProjectSecret {
  id: string;
  project_id: string;
  key: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

interface ProjectSecretsPanelProps {
  projectId: string | null;
}

export function ProjectSecretsPanel({ projectId }: ProjectSecretsPanelProps) {
  const [secrets, setSecrets] = useState<ProjectSecret[]>([]);
  const [loading, setLoading] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const fetchSecrets = useCallback(async () => {
    if (!projectId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("project_secrets")
        .select("id, project_id, key, description, created_at, updated_at")
        .eq("project_id", projectId)
        .order("key");

      if (error) throw error;
      setSecrets((data || []) as ProjectSecret[]);
    } catch (error: any) {
      toast({
        title: "Error loading secrets",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [projectId, toast]);

  useEffect(() => {
    fetchSecrets();
  }, [fetchSecrets]);

  const handleAddSecret = async () => {
    if (!projectId || !newKey.trim() || !newValue.trim()) return;

    setSaving(true);
    try {
      // Use server-side encryption via edge function
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-secrets`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({
            action: 'create',
            projectId,
            key: newKey,
            value: newValue,
            description: newDescription || null
          })
        }
      );

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to add secret');
      }

      toast({ title: "Secret added", description: newKey });
      setNewKey("");
      setNewValue("");
      setNewDescription("");
      setAddDialogOpen(false);
      fetchSecrets();
    } catch (error: any) {
      toast({
        title: "Error adding secret",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSecret = async (secretId: string, key: string) => {
    try {
      // Use server-side deletion via edge function
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-secrets`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({
            action: 'delete',
            projectId,
            secretId
          })
        }
      );

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete secret');
      }

      toast({ title: "Secret deleted", description: key });
      fetchSecrets();
    } catch (error: any) {
      toast({
        title: "Error deleting secret",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  if (!projectId) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          <Key className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="font-medium">No Project Selected</p>
          <p className="text-sm mt-1">Select a project to manage secrets</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-primary" />
          <h2 className="font-semibold">Environment Variables</h2>
        </div>

        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5">
              <Plus className="w-4 h-4" />
              Add Secret
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Environment Variable</DialogTitle>
              <DialogDescription>
                Add a secret that will be available to your project at runtime.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="key">Key</Label>
                <Input
                  id="key"
                  placeholder="API_KEY"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'))}
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">
                  Use SCREAMING_SNAKE_CASE (e.g., STRIPE_SECRET_KEY)
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="value">Value</Label>
                <Input
                  id="value"
                  type="password"
                  placeholder="Enter secret value..."
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description (optional)</Label>
                <Input
                  id="description"
                  placeholder="What is this secret used for?"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleAddSecret} 
                disabled={!newKey.trim() || !newValue.trim() || saving}
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Adding...
                  </>
                ) : (
                  "Add Secret"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-border/50">
        <CardHeader className="py-3">
          <CardDescription className="text-xs">
            Secrets are encrypted and only accessible at runtime. They won't appear in your code.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : secrets.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Key className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No secrets configured</p>
              <p className="text-xs mt-1">Add your first environment variable</p>
            </div>
          ) : (
            <ScrollArea className="max-h-[400px]">
              <div className="divide-y divide-border/50">
                {secrets.map((secret) => (
                  <SecretRow
                    key={secret.id}
                    secret={secret}
                    onDelete={handleDeleteSecret}
                  />
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <div className="mt-4 p-3 rounded-lg bg-muted/30 border border-border/50">
        <h4 className="text-xs font-medium mb-2 flex items-center gap-1.5">
          <Settings className="w-3.5 h-3.5" />
          Usage in Code
        </h4>
        <pre className="text-xs font-mono text-muted-foreground bg-background p-2 rounded">
          {`// Access in Edge Functions
const apiKey = Deno.env.get("YOUR_SECRET_KEY");

// Access in client code (not recommended)
const key = import.meta.env.VITE_YOUR_KEY;`}
        </pre>
      </div>
    </div>
  );
}

interface SecretRowProps {
  secret: ProjectSecret;
  onDelete: (id: string, key: string) => void;
}

function SecretRow({ secret, onDelete }: SecretRowProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyKey = async () => {
    await navigator.clipboard.writeText(secret.key);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        <Key className="w-4 h-4 text-muted-foreground shrink-0" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-medium truncate">
              {secret.key}
            </span>
            <Badge variant="outline" className="text-[10px] py-0 shrink-0">
              encrypted
            </Badge>
          </div>
          {secret.description && (
            <p className="text-xs text-muted-foreground truncate">
              {secret.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={handleCopyKey}
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-green-500" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive">
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Secret</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete <strong>{secret.key}</strong>? 
                This action cannot be undone and may break your application.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => onDelete(secret.id, secret.key)}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
