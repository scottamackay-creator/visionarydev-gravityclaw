import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Figma, Link2, Key, Loader2, Info, Image, Palette } from "lucide-react";
import { toast } from "sonner";

interface FigmaImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (prompt: string) => void;
}

export function FigmaImportModal({ open, onOpenChange, onImport }: FigmaImportModalProps) {
  const [figmaUrl, setFigmaUrl] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleAnalyze = async () => {
    if (!figmaUrl) {
      toast.error("Please enter a Figma URL");
      return;
    }

    if (!figmaUrl.includes("figma.com")) {
      toast.error("Please enter a valid Figma URL");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("figma-analyze", {
        body: { url: figmaUrl, accessToken: accessToken || undefined },
      });

      if (error) throw error;
      setResult(data);
    } catch (error) {
      console.error("Figma analyze error:", error);
      toast.error("Failed to analyze Figma file");
    } finally {
      setLoading(false);
    }
  };

  const handleImport = () => {
    if (result?.prompt) {
      onImport(result.prompt);
      onOpenChange(false);
      toast.success("Figma design context sent to AI");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Figma className="w-5 h-5" />
            Import from Figma
          </DialogTitle>
          <DialogDescription>
            Paste your Figma file URL to recreate the design
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="url" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="url" className="gap-2">
              <Link2 className="w-4 h-4" />
              URL
            </TabsTrigger>
            <TabsTrigger value="token" className="gap-2">
              <Key className="w-4 h-4" />
              With Token
            </TabsTrigger>
          </TabsList>

          <TabsContent value="url" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Figma File URL</Label>
              <Input
                value={figmaUrl}
                onChange={(e) => setFigmaUrl(e.target.value)}
                placeholder="https://www.figma.com/file/..."
              />
            </div>

            <Alert>
              <Info className="w-4 h-4" />
              <AlertDescription className="text-sm">
                Without a Personal Access Token, you'll need to describe or screenshot your design for best results.
              </AlertDescription>
            </Alert>
          </TabsContent>

          <TabsContent value="token" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Figma File URL</Label>
              <Input
                value={figmaUrl}
                onChange={(e) => setFigmaUrl(e.target.value)}
                placeholder="https://www.figma.com/file/..."
              />
            </div>

            <div className="space-y-2">
              <Label>Personal Access Token (Optional)</Label>
              <Input
                type="password"
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                placeholder="figd_..."
              />
              <p className="text-xs text-muted-foreground">
                Get your token from Figma Settings → Personal Access Tokens
              </p>
            </div>
          </TabsContent>
        </Tabs>

        {result && (
          <div className="space-y-3 p-4 bg-muted rounded-lg">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Palette className="w-4 h-4 text-primary" />
              File detected: {result.fileKey}
            </div>
            {result.nodeId && (
              <p className="text-sm text-muted-foreground">
                Selected frame: {result.nodeId}
              </p>
            )}
            <div className="space-y-2">
              <p className="text-sm font-medium">To recreate this design:</p>
              <ul className="text-sm text-muted-foreground space-y-1">
                {result.instructions?.map((instruction: string, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-primary">•</span>
                    {instruction}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <Button
            onClick={handleAnalyze}
            disabled={loading || !figmaUrl}
            variant="outline"
            className="flex-1"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Figma className="w-4 h-4 mr-2" />
            )}
            Analyze
          </Button>
          <Button
            onClick={handleImport}
            disabled={!result}
            className="flex-1"
          >
            <Image className="w-4 h-4 mr-2" />
            Import Design
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
