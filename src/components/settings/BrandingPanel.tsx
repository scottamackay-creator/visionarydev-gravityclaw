import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Save, Crown, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getPublishedUrl } from "@/lib/canonicalUrl";

interface BrandingPanelProps {
  projectId: string | null;
}

export function BrandingPanel({ projectId }: BrandingPanelProps) {
  const { subscriptionTier } = useAuth();
  const [siteName, setSiteName] = useState("");
  const [hideBranding, setHideBranding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const canHideBranding = subscriptionTier === "pro" || subscriptionTier === "enterprise";

  useEffect(() => {
    if (!projectId) {
      setLoading(false);
      return;
    }

    const fetchBranding = async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("site_name, hide_branding")
        .eq("id", projectId)
        .single();

      if (!error && data) {
        setSiteName(data.site_name || "");
        setHideBranding(data.hide_branding || false);
      }
      setLoading(false);
    };

    fetchBranding();
  }, [projectId]);

  const handleSave = async () => {
    if (!projectId) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from("projects")
        .update({
          site_name: siteName || null,
          hide_branding: canHideBranding ? hideBranding : false,
        })
        .eq("id", projectId);

      if (error) throw error;

      toast.success("Branding settings saved!");
    } catch (error) {
      console.error("Error saving branding:", error);
      toast.error("Failed to save branding settings");
    } finally {
      setSaving(false);
    }
  };

  if (!projectId) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Save your project first to configure branding.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-20 bg-muted rounded-lg" />
        <div className="h-20 bg-muted rounded-lg" />
      </div>
    );
  }

  const currentYear = new Date().getFullYear();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Site Name</CardTitle>
          <CardDescription>
            Your business or site name shown in the footer copyright
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="e.g., Acme Corp, My Portfolio"
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            className="max-w-md"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Hide VisionaryDev.Pro Badge</CardTitle>
              <CardDescription>
                Remove "Built with VisionaryDev.Pro" from your published sites
              </CardDescription>
            </div>
            {!canHideBranding && (
              <Badge variant="secondary" className="gap-1">
                <Crown className="w-3 h-3" />
                Pro+
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="hide-branding" className="flex items-center gap-2">
              {hideBranding ? (
                <EyeOff className="w-4 h-4 text-muted-foreground" />
              ) : (
                <Eye className="w-4 h-4 text-muted-foreground" />
              )}
              {hideBranding ? "Badge hidden" : "Badge visible"}
            </Label>
            <Switch
              id="hide-branding"
              checked={hideBranding}
              onCheckedChange={setHideBranding}
              disabled={!canHideBranding}
            />
          </div>
          
          {!canHideBranding && (
            <p className="text-sm text-muted-foreground">
              Upgrade to Pro or Enterprise to remove VisionaryDev branding from your sites.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Preview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Badge Preview</CardTitle>
          <CardDescription>
            How your footer badge will appear on published sites
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="bg-muted/50 rounded-lg p-4 flex justify-end">
            <div className="text-right text-[10px] text-muted-foreground/60">
              <div>© {currentYear} {siteName || "Your Site"}</div>
              {!hideBranding && (
                <a href={getPublishedUrl()} target="_blank" rel="noopener noreferrer" className="text-muted-foreground/60 hover:underline">
                  Built with VisionaryDev.Pro
                </a>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Button onClick={handleSave} disabled={saving} className="gap-2">
        <Save className="w-4 h-4" />
        {saving ? "Saving..." : "Save Branding"}
      </Button>
    </div>
  );
}
