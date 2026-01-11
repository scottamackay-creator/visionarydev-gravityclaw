import { useState } from "react";
import { useProjectDomains } from "@/hooks/useProjectDomains";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { 
  Globe, 
  Plus, 
  Trash2, 
  CheckCircle, 
  AlertCircle, 
  Shield, 
  Star,
  Loader2,
  Copy,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

interface DomainsPanelProps {
  projectId: string | null;
}

export function DomainsPanel({ projectId }: DomainsPanelProps) {
  const {
    domains,
    loading,
    verifying,
    addDomain,
    removeDomain,
    verifyDomain,
    setPrimaryDomain,
  } = useProjectDomains(projectId);

  const [newDomain, setNewDomain] = useState("");

  const handleAddDomain = async () => {
    if (!newDomain.trim()) return;
    
    // Basic domain validation
    const domainRegex = /^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/;
    if (!domainRegex.test(newDomain.toLowerCase().trim())) {
      toast.error("Please enter a valid domain name");
      return;
    }

    await addDomain(newDomain);
    setNewDomain("");
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  const getStatusBadge = (domain: { verified: boolean; ssl_status: string }) => {
    if (domain.verified && domain.ssl_status === "active") {
      return <Badge variant="default" className="gap-1"><Shield className="w-3 h-3" /> Active</Badge>;
    }
    if (domain.verified) {
      return <Badge variant="secondary" className="gap-1"><CheckCircle className="w-3 h-3" /> Verified</Badge>;
    }
    return <Badge variant="outline" className="gap-1"><AlertCircle className="w-3 h-3" /> Pending</Badge>;
  };

  return (
    <div className="space-y-4">
      {/* Add Domain Form */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Globe className="w-5 h-5" />
            Custom Domains
          </CardTitle>
          <CardDescription>
            Connect your own domain to your published project
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder="yourdomain.com"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddDomain()}
            />
            <Button
              onClick={handleAddDomain}
              disabled={loading || !newDomain.trim()}
              className="gap-1.5"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Add
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Domain List */}
      {domains.length > 0 ? (
        <div className="space-y-3">
          {domains.map((domain) => (
            <Card key={domain.id}>
              <CardContent className="py-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {domain.is_primary && (
                      <Star className="w-4 h-4 text-yellow-500 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="font-medium truncate">{domain.domain}</p>
                      <p className="text-xs text-muted-foreground">
                        {domain.verified ? "DNS configured" : "Verification required"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {getStatusBadge(domain)}
                  </div>
                </div>

                {!domain.verified && domain.verification_token && (
                  <Alert className="mt-4">
                    <AlertCircle className="w-4 h-4" />
                    <AlertTitle>DNS Configuration Required</AlertTitle>
                    <AlertDescription className="space-y-3 mt-2">
                      <p className="text-sm">Add these DNS records to your domain:</p>
                      
                      <div className="space-y-2 text-xs font-mono bg-muted/50 p-3 rounded">
                        <div className="flex justify-between items-center">
                          <span>A Record: @ → 185.158.133.1</span>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6"
                            onClick={() => copyToClipboard("185.158.133.1")}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>A Record: www → 185.158.133.1</span>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6"
                            onClick={() => copyToClipboard("185.158.133.1")}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>TXT Record: _lovable → {domain.verification_token}</span>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6"
                            onClick={() => copyToClipboard(domain.verification_token!)}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex gap-2 mt-4">
                  {!domain.verified && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => verifyDomain(domain.id)}
                      disabled={verifying === domain.id}
                    >
                      {verifying === domain.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      Verify DNS
                    </Button>
                  )}
                  {domain.verified && !domain.is_primary && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => setPrimaryDomain(domain.id)}
                    >
                      <Star className="w-3.5 h-3.5" />
                      Set Primary
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 text-destructive hover:text-destructive"
                    onClick={() => removeDomain(domain.id)}
                    disabled={loading}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          <Globe className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No custom domains configured</p>
          <p className="text-sm mt-1">Add a domain above to get started</p>
        </div>
      )}
    </div>
  );
}
