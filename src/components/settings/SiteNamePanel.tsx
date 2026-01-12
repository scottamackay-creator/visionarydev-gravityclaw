import { useState, useEffect } from "react";
import { useSiteName } from "@/hooks/useSiteName";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Globe2, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  Sparkles,
  Copy,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

interface SiteNamePanelProps {
  projectId: string | null;
  projectTitle?: string;
}

export function SiteNamePanel({ projectId, projectTitle }: SiteNamePanelProps) {
  const {
    siteName,
    loading,
    checking,
    available,
    validateFormat,
    checkAvailability,
    updateSiteName,
    generateFromTitle,
    getSubdomainUrl,
  } = useSiteName({ projectId });

  const [inputValue, setInputValue] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  // Initialize input with current site name
  useEffect(() => {
    if (siteName) {
      setInputValue(siteName);
    }
  }, [siteName]);

  // Debounced availability check
  useEffect(() => {
    if (!inputValue || inputValue === siteName) {
      setValidationError(null);
      return;
    }

    const validation = validateFormat(inputValue);
    if (!validation.valid) {
      setValidationError(validation.error || "Invalid format");
      return;
    }

    setValidationError(null);
    const timeout = setTimeout(() => {
      checkAvailability(inputValue);
    }, 500);

    return () => clearTimeout(timeout);
  }, [inputValue, siteName]);

  const handleSuggest = () => {
    if (projectTitle) {
      const suggested = generateFromTitle(projectTitle);
      setInputValue(suggested);
    }
  };

  const handleSave = async () => {
    if (!inputValue) return;
    const success = await updateSiteName(inputValue);
    if (success) {
      // Input already syncs with siteName via useEffect
    }
  };

  const copyUrl = () => {
    const url = getSubdomainUrl(inputValue);
    navigator.clipboard.writeText(url);
    toast.success("URL copied to clipboard");
  };

  const hasChanges = inputValue !== siteName;
  const canSave = hasChanges && available === true && !validationError && inputValue.length >= 3;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Globe2 className="w-5 h-5" />
          Subdomain
        </CardTitle>
        <CardDescription>
          Choose a unique subdomain for your published site
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Input with status indicator */}
        <div className="space-y-2">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input
                placeholder="my-awesome-site"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                className="pr-10"
                disabled={loading}
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {checking && (
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                )}
                {!checking && hasChanges && available === true && !validationError && (
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                )}
                {!checking && hasChanges && (available === false || validationError) && (
                  <XCircle className="w-4 h-4 text-destructive" />
                )}
              </div>
            </div>
            {projectTitle && !siteName && (
              <Button
                variant="outline"
                size="icon"
                onClick={handleSuggest}
                title="Generate from title"
              >
                <Sparkles className="w-4 h-4" />
              </Button>
            )}
          </div>

          {/* Validation error */}
          {validationError && (
            <p className="text-xs text-destructive">{validationError}</p>
          )}

          {/* Availability status */}
          {!validationError && hasChanges && !checking && (
            <p className={`text-xs ${available ? "text-green-600" : "text-destructive"}`}>
              {available ? "✓ This subdomain is available" : "✗ This subdomain is taken"}
            </p>
          )}
        </div>

        {/* Preview URL */}
        {inputValue && !validationError && (
          <Alert className="bg-muted/50">
            <Globe2 className="w-4 h-4" />
            <AlertDescription className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm truncate">
                {getSubdomainUrl(inputValue)}
              </span>
              <div className="flex gap-1 shrink-0">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={copyUrl}>
                  <Copy className="w-3.5 h-3.5" />
                </Button>
                {siteName === inputValue && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => window.open(getSubdomainUrl(), "_blank")}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Current status */}
        {siteName && (
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Active: {siteName}
            </Badge>
          </div>
        )}

        {/* Save button */}
        <Button
          onClick={handleSave}
          disabled={!canSave || loading}
          className="w-full gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>Save Subdomain</>
          )}
        </Button>

        {/* Help text */}
        <p className="text-xs text-muted-foreground">
          Your site will be available at <span className="font-mono">[name].visionarydev.pro</span> after publishing.
          Use 3-50 lowercase letters, numbers, and hyphens.
        </p>
      </CardContent>
    </Card>
  );
}
