import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Scale, Shield, FileText, Globe, AlertTriangle, CheckCircle, XCircle, Info, Loader2, Sparkles, Download, MapPin } from "lucide-react";
import { useLegalAudit } from "@/hooks/useLegalAudit";
import { useLexMemory } from "@/hooks/useLexMemory";
import { detectUserRegion, type DetectedRegion } from "@/utils/regionDetection";
import { motion } from "framer-motion";
import { toast } from "sonner";

const REGIONS = [
  { value: "EU", label: "European Union (GDPR)" },
  { value: "UK", label: "United Kingdom (UK GDPR)" },
  { value: "US-CA", label: "California (CCPA)" },
  { value: "US", label: "United States (ADA)" },
  { value: "CA", label: "Canada (PIPEDA)" },
  { value: "AU", label: "Australia (Privacy Act)" },
  { value: "BR", label: "Brazil (LGPD)" },
];

export function LexLegalLab() {
  const [selectedRegion, setSelectedRegion] = useState("EU");
  const [detectedRegion, setDetectedRegion] = useState<DetectedRegion | null>(null);
  const { audits, latestAudit, regulations, isRunning, runAudit, generateDocument } = useLegalAudit();
  const { sendLearningSignal } = useLexMemory();
  const printRef = useRef<HTMLDivElement>(null);

  // Auto-detect region on mount
  useEffect(() => {
    const detected = detectUserRegion();
    setDetectedRegion(detected);
    setSelectedRegion(detected.code);
  }, []);

  // PDF Export function
  const handleExportPDF = () => {
    if (!latestAudit) {
      toast.error("No audit to export");
      return;
    }
    
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error("Please allow popups to export PDF");
      return;
    }

    const findings = latestAudit.findings || [];
    const findingsHtml = findings.map((f: { status: string; requirement: string; severity: string; description: string; remediation?: string }) => `
      <div class="finding ${f.status}">
        <div class="finding-header">
          <span class="status-icon">${f.status === 'pass' ? '✓' : f.status === 'fail' ? '✗' : '⚠'}</span>
          <strong>${f.requirement}</strong>
          <span class="severity ${f.severity}">${f.severity}</span>
        </div>
        <p>${f.description}</p>
        ${f.remediation ? `<p class="remediation">💡 ${f.remediation}</p>` : ''}
      </div>
    `).join('');

    printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
  <title>Compliance Audit Report - ${latestAudit.region}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; color: #1e293b; }
    .header { background: linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%); color: white; padding: 30px; border-radius: 12px; margin-bottom: 30px; }
    .header h1 { font-size: 28px; margin-bottom: 8px; }
    .header p { opacity: 0.9; }
    .meta { display: flex; gap: 20px; margin: 20px 0; padding: 20px; background: #f8fafc; border-radius: 8px; }
    .meta-item { flex: 1; }
    .meta-label { font-size: 12px; color: #64748b; text-transform: uppercase; }
    .meta-value { font-size: 18px; font-weight: 600; }
    .score-section { text-align: center; padding: 30px; background: #f0fdf4; border-radius: 12px; margin: 20px 0; }
    .score { font-size: 64px; font-weight: bold; color: ${(latestAudit.score || 0) >= 70 ? '#22c55e' : (latestAudit.score || 0) >= 50 ? '#eab308' : '#ef4444'}; }
    .finding { border: 1px solid #e2e8f0; padding: 16px; border-radius: 8px; margin: 12px 0; }
    .finding.pass { border-left: 4px solid #22c55e; }
    .finding.fail { border-left: 4px solid #ef4444; }
    .finding.warning { border-left: 4px solid #eab308; }
    .finding-header { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
    .status-icon { font-size: 18px; }
    .severity { font-size: 11px; padding: 2px 8px; border-radius: 4px; background: #f1f5f9; }
    .severity.critical { background: #fef2f2; color: #dc2626; }
    .severity.high { background: #fff7ed; color: #ea580c; }
    .severity.medium { background: #fefce8; color: #ca8a04; }
    .severity.low { background: #eff6ff; color: #2563eb; }
    .remediation { color: #0891b2; font-size: 14px; margin-top: 8px; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center; color: #64748b; font-size: 12px; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>⚖️ Agent Lex Compliance Report</h1>
    <p>AI-Powered Legal Compliance Audit</p>
  </div>
  
  <div class="meta">
    <div class="meta-item">
      <div class="meta-label">Region</div>
      <div class="meta-value">${latestAudit.region}</div>
    </div>
    <div class="meta-item">
      <div class="meta-label">Date</div>
      <div class="meta-value">${new Date(latestAudit.created_at).toLocaleDateString()}</div>
    </div>
    <div class="meta-item">
      <div class="meta-label">Status</div>
      <div class="meta-value">${latestAudit.status}</div>
    </div>
  </div>
  
  <div class="score-section">
    <div class="score">${latestAudit.score || 0}/100</div>
    <p>Overall Compliance Score</p>
  </div>
  
  <h2 style="margin: 30px 0 20px;">Findings</h2>
  ${findingsHtml}
  
  <div class="footer">
    <p><strong>⚖️ Agent Lex</strong> | "Seeing the fine print so you don't miss it"</p>
    <p style="margin-top: 10px;">This is AI-generated compliance guidance, NOT legal advice. Consult qualified legal counsel before commercial deployment.</p>
    <p style="margin-top: 5px;">Generated by VisionaryDev.Pro</p>
  </div>
</body>
</html>
    `);
    printWindow.document.close();
    printWindow.print();
    
    // Log learning signal
    sendLearningSignal('useful', { findingType: 'pdf_export', regulationCode: latestAudit.region });
    toast.success("PDF export ready");
  };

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
      {/* Enhanced Header with Gradient */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-xl bg-gradient-to-r from-blue-500/10 via-cyan-500/10 to-teal-500/10 border border-blue-500/20 p-6"
      >
        {/* Animated background orbs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-blue-500/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />
        </div>
        
        <div className="relative flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <motion.div 
              initial={{ scale: 0.8, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200 }}
              className="p-3 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl border border-blue-500/30"
            >
              <Scale className="h-8 w-8 text-blue-500" />
            </motion.div>
            <div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 via-cyan-400 to-teal-400 bg-clip-text text-transparent">
                Agent Lex
              </h2>
              <p className="text-muted-foreground flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-400" />
                "Seeing the fine print so you don't miss it"
              </p>
            </div>
          </div>
          <Badge variant="outline" className="border-blue-500/50 text-blue-400 bg-blue-500/5">
            <Shield className="h-3 w-3 mr-1" />
            Guidance Only - Not Legal Advice
          </Badge>
        </div>
      </motion.div>

      <Tabs defaultValue="audit" className="space-y-4">
        <TabsList className="bg-blue-500/5 border border-blue-500/20">
          <TabsTrigger value="audit" className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">Run Audit</TabsTrigger>
          <TabsTrigger value="results" className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">Results</TabsTrigger>
          <TabsTrigger value="documents" className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">Documents</TabsTrigger>
          <TabsTrigger value="regulations" className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">Regulations</TabsTrigger>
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
              <div className="flex gap-4 flex-wrap">
                <div className="flex-1 min-w-[200px]">
                  <Select value={selectedRegion} onValueChange={setSelectedRegion}>
                    <SelectTrigger className="w-full">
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
                  {detectedRegion && (
                    <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      <span>Detected: {detectedRegion.label}</span>
                      <Badge variant="outline" className="text-[10px] py-0 px-1">
                        {detectedRegion.confidence}
                      </Badge>
                    </div>
                  )}
                </div>
                <Button
                  onClick={() => runAudit({ region: selectedRegion })}
                  disabled={isRunning}
                  className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white border-0"
                >
                  {isRunning ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Lex is analyzing...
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
                  <div className="flex items-center gap-2">
                    <Badge>{latestAudit.region}</Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleExportPDF}
                      className="gap-1"
                    >
                      <Download className="h-4 w-4" />
                      Export PDF
                    </Button>
                  </div>
                </CardTitle>
                <CardDescription>
                  {new Date(latestAudit.created_at).toLocaleDateString()}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-96">
                  <div className="space-y-3" ref={printRef}>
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
