import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Scale, Shield, FileText, Globe, AlertTriangle, CheckCircle, XCircle, Info, Loader2 } from "lucide-react";
import { useLegalAudit } from "@/hooks/useLegalAudit";

const REGIONS = [
  { value: "EU", label: "European Union (GDPR)" },
  { value: "US-CA", label: "California (CCPA)" },
  { value: "US", label: "United States (ADA)" },
  { value: "CA", label: "Canada (PIPEDA)" },
  { value: "AU", label: "Australia (Privacy Act)" },
  { value: "BR", label: "Brazil (LGPD)" },
];

export function LexLegalLab() {
  const [selectedRegion, setSelectedRegion] = useState("EU");
  const { audits, latestAudit, regulations, isRunning, runAudit, generateDocument } = useLegalAudit();

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical": return "bg-red-500";
      case "high": return "bg-orange-500";
      case "medium": return "bg-yellow-500";
      case "low": return "bg-blue-500";
      default: return "bg-muted";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pass": return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "fail": return <XCircle className="h-4 w-4 text-red-500" />;
      case "warning": return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      default: return <Info className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Scale className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Agent Lex</h2>
            <p className="text-muted-foreground">Legal Compliance Auditor</p>
          </div>
        </div>
        <Badge variant="outline" className="text-xs">
          <Shield className="h-3 w-3 mr-1" />
          Guidance Only - Not Legal Advice
        </Badge>
      </div>

      <Tabs defaultValue="audit" className="space-y-4">
        <TabsList>
          <TabsTrigger value="audit">Run Audit</TabsTrigger>
          <TabsTrigger value="results">Results</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="regulations">Regulations</TabsTrigger>
        </TabsList>

        {/* Audit Tab */}
        <TabsContent value="audit" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Compliance Audit</CardTitle>
              <CardDescription>
                Select your target region to run a legal compliance check
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <Select value={selectedRegion} onValueChange={setSelectedRegion}>
                  <SelectTrigger className="w-64">
                    <SelectValue placeholder="Select region" />
                  </SelectTrigger>
                  <SelectContent>
                    {REGIONS.map((region) => (
                      <SelectItem key={region.value} value={region.value}>
                        <div className="flex items-center gap-2">
                          <Globe className="h-4 w-4" />
                          {region.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  onClick={() => runAudit({ region: selectedRegion })}
                  disabled={isRunning}
                >
                  {isRunning ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Scale className="h-4 w-4 mr-2" />
                      Run Audit
                    </>
                  )}
                </Button>
              </div>

              {latestAudit && latestAudit.status === "completed" && (
                <div className="pt-4 border-t space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Compliance Score</span>
                    <span className="text-2xl font-bold">{latestAudit.score}/100</span>
                  </div>
                  <Progress value={latestAudit.score || 0} className="h-3" />
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Results Tab */}
        <TabsContent value="results" className="space-y-4">
          {latestAudit ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Latest Audit Results</span>
                  <Badge>{latestAudit.region}</Badge>
                </CardTitle>
                <CardDescription>
                  {new Date(latestAudit.created_at).toLocaleDateString()}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-96">
                  <div className="space-y-3">
                    {latestAudit.findings?.map((finding, i) => (
                      <div key={i} className="p-3 border rounded-lg space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(finding.status)}
                            <span className="font-medium">{finding.requirement}</span>
                          </div>
                          <Badge className={getSeverityColor(finding.severity)}>
                            {finding.severity}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{finding.description}</p>
                        {finding.remediation && (
                          <p className="text-sm text-primary">💡 {finding.remediation}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <Scale className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No audits yet. Run your first audit to see results.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {["privacy", "terms", "cookies", "gdpr", "ccpa"].map((type) => (
              <Card key={type} className="cursor-pointer hover:border-primary transition-colors">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    {type.charAt(0).toUpperCase() + type.slice(1)} Policy
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => generateDocument(type as "privacy" | "terms" | "cookies" | "gdpr" | "ccpa")}
                  >
                    Generate Template
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Regulations Tab */}
        <TabsContent value="regulations" className="space-y-4">
          <ScrollArea className="h-[500px]">
            <div className="space-y-4">
              {regulations?.map((reg) => (
                <Card key={reg.id}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>{reg.regulation_name}</span>
                      <Badge variant="outline">{reg.region}</Badge>
                    </CardTitle>
                    <CardDescription>{reg.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {reg.requirements?.slice(0, 3).map((req) => (
                        <div key={req.id} className="flex items-start gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
                          <div>
                            <span className="font-medium">{req.name}</span>
                            {req.required && <Badge variant="destructive" className="ml-2 text-xs">Required</Badge>}
                          </div>
                        </div>
                      ))}
                    </div>
                    {reg.official_url && (
                      <a
                        href={reg.official_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline mt-3 inline-block"
                      >
                        Official Documentation →
                      </a>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {/* Disclaimer */}
      <div className="p-4 bg-muted/50 rounded-lg text-xs text-muted-foreground">
        <strong>⚖️ Disclaimer:</strong> Agent Lex provides AI-generated compliance guidance, not legal advice. 
        Regulations change frequently. Always verify requirements with official sources and consult qualified 
        legal counsel before commercial deployment.
      </div>
    </div>
  );
}
