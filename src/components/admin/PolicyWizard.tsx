import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  FileText, 
  ArrowLeft, 
  ArrowRight, 
  Check, 
  Building2,
  Globe,
  Database,
  Users,
  Download,
  Copy,
  Loader2,
  Sparkles
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

interface WizardData {
  // Step 1: Company Details
  companyName: string;
  websiteUrl: string;
  contactEmail: string;
  address: string;
  
  // Step 2: Data Collection
  collectsEmail: boolean;
  collectsName: boolean;
  collectsPhone: boolean;
  collectsPayment: boolean;
  collectsLocation: boolean;
  collectsAnalytics: boolean;
  collectsCookies: boolean;
  otherData: string;
  
  // Step 3: Third-Party Services
  usesGoogleAnalytics: boolean;
  usesStripe: boolean;
  usesMailchimp: boolean;
  usesSocialLogin: boolean;
  usesCloudflare: boolean;
  usesAws: boolean;
  otherServices: string;
  
  // Step 4: Regions
  targetEU: boolean;
  targetUS: boolean;
  targetUK: boolean;
  targetCA: boolean;
  targetAU: boolean;
  targetGlobal: boolean;
}

const initialData: WizardData = {
  companyName: "",
  websiteUrl: "",
  contactEmail: "",
  address: "",
  collectsEmail: true,
  collectsName: true,
  collectsPhone: false,
  collectsPayment: false,
  collectsLocation: false,
  collectsAnalytics: true,
  collectsCookies: true,
  otherData: "",
  usesGoogleAnalytics: false,
  usesStripe: false,
  usesMailchimp: false,
  usesSocialLogin: false,
  usesCloudflare: false,
  usesAws: false,
  otherServices: "",
  targetEU: true,
  targetUS: true,
  targetUK: false,
  targetCA: false,
  targetAU: false,
  targetGlobal: false,
};

const STEPS = [
  { id: 1, title: "Company Details", icon: Building2, description: "Basic information about your business" },
  { id: 2, title: "Data Collection", icon: Database, description: "What data do you collect?" },
  { id: 3, title: "Third-Party Services", icon: Globe, description: "External services you use" },
  { id: 4, title: "Target Regions", icon: Users, description: "Where are your users?" },
  { id: 5, title: "Review & Generate", icon: FileText, description: "Generate your documents" },
];

export function PolicyWizard() {
  const [currentStep, setCurrentStep] = useState(1);
  const [data, setData] = useState<WizardData>(initialData);
  const [generating, setGenerating] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<{
    privacyPolicy: string;
    termsOfService: string;
    cookiePolicy: string;
  } | null>(null);

  const updateData = (updates: Partial<WizardData>) => {
    setData(prev => ({ ...prev, ...updates }));
  };

  const nextStep = () => {
    if (currentStep < 5) setCurrentStep(prev => prev + 1);
  };

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep(prev => prev - 1);
  };

  const generateDocuments = async () => {
    setGenerating(true);
    
    try {
      // Build context from wizard data
      const context = buildContext();
      
      // Generate each document type
      const [privacyRes, termsRes, cookieRes] = await Promise.all([
        supabase.functions.invoke("legal-generator", {
          body: { type: "privacy", context }
        }),
        supabase.functions.invoke("legal-generator", {
          body: { type: "terms", context }
        }),
        supabase.functions.invoke("legal-generator", {
          body: { type: "cookie", context }
        })
      ]);

      setGeneratedContent({
        privacyPolicy: privacyRes.data?.content || "Failed to generate privacy policy",
        termsOfService: termsRes.data?.content || "Failed to generate terms of service",
        cookiePolicy: cookieRes.data?.content || "Failed to generate cookie policy"
      });

      toast.success("Documents generated successfully!");
    } catch (error) {
      console.error("Generation error:", error);
      toast.error("Failed to generate documents");
    } finally {
      setGenerating(false);
    }
  };

  const buildContext = () => {
    const dataTypes: string[] = [];
    if (data.collectsEmail) dataTypes.push("email addresses");
    if (data.collectsName) dataTypes.push("names");
    if (data.collectsPhone) dataTypes.push("phone numbers");
    if (data.collectsPayment) dataTypes.push("payment information");
    if (data.collectsLocation) dataTypes.push("location data");
    if (data.collectsAnalytics) dataTypes.push("analytics data");
    if (data.collectsCookies) dataTypes.push("cookies");
    if (data.otherData) dataTypes.push(data.otherData);

    const services: string[] = [];
    if (data.usesGoogleAnalytics) services.push("Google Analytics");
    if (data.usesStripe) services.push("Stripe");
    if (data.usesMailchimp) services.push("Mailchimp");
    if (data.usesSocialLogin) services.push("Social Login Providers");
    if (data.usesCloudflare) services.push("Cloudflare");
    if (data.usesAws) services.push("Amazon Web Services");
    if (data.otherServices) services.push(data.otherServices);

    const regions: string[] = [];
    if (data.targetEU) regions.push("European Union (GDPR)");
    if (data.targetUS) regions.push("United States (CCPA)");
    if (data.targetUK) regions.push("United Kingdom (UK GDPR)");
    if (data.targetCA) regions.push("Canada (PIPEDA)");
    if (data.targetAU) regions.push("Australia (Privacy Act)");
    if (data.targetGlobal) regions.push("Global");

    return {
      companyName: data.companyName,
      websiteUrl: data.websiteUrl,
      contactEmail: data.contactEmail,
      address: data.address,
      dataTypes,
      thirdPartyServices: services,
      targetRegions: regions,
    };
  };

  const copyToClipboard = (content: string, type: string) => {
    navigator.clipboard.writeText(content);
    toast.success(`${type} copied to clipboard!`);
  };

  const downloadDocument = (content: string, filename: string) => {
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="companyName">Company/Website Name *</Label>
              <Input
                id="companyName"
                value={data.companyName}
                onChange={(e) => updateData({ companyName: e.target.value })}
                placeholder="My Awesome Company"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="websiteUrl">Website URL *</Label>
              <Input
                id="websiteUrl"
                value={data.websiteUrl}
                onChange={(e) => updateData({ websiteUrl: e.target.value })}
                placeholder="https://example.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactEmail">Contact Email *</Label>
              <Input
                id="contactEmail"
                type="email"
                value={data.contactEmail}
                onChange={(e) => updateData({ contactEmail: e.target.value })}
                placeholder="privacy@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Business Address</Label>
              <Textarea
                id="address"
                value={data.address}
                onChange={(e) => updateData({ address: e.target.value })}
                placeholder="123 Main St, City, Country"
                rows={2}
              />
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Select all types of data you collect from users:</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "collectsEmail", label: "Email addresses" },
                { key: "collectsName", label: "Names" },
                { key: "collectsPhone", label: "Phone numbers" },
                { key: "collectsPayment", label: "Payment information" },
                { key: "collectsLocation", label: "Location data" },
                { key: "collectsAnalytics", label: "Usage/Analytics data" },
                { key: "collectsCookies", label: "Cookies" },
              ].map(({ key, label }) => (
                <label key={key} className="flex items-center gap-2 p-3 rounded-lg border border-border/50 hover:bg-muted/50 cursor-pointer transition-colors">
                  <Checkbox
                    checked={data[key as keyof WizardData] as boolean}
                    onCheckedChange={(checked) => updateData({ [key]: checked })}
                  />
                  <span className="text-sm">{label}</span>
                </label>
              ))}
            </div>
            <div className="space-y-2">
              <Label htmlFor="otherData">Other data collected</Label>
              <Input
                id="otherData"
                value={data.otherData}
                onChange={(e) => updateData({ otherData: e.target.value })}
                placeholder="e.g., profile pictures, preferences..."
              />
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Select third-party services your website uses:</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "usesGoogleAnalytics", label: "Google Analytics" },
                { key: "usesStripe", label: "Stripe (Payments)" },
                { key: "usesMailchimp", label: "Mailchimp/Email Marketing" },
                { key: "usesSocialLogin", label: "Social Login (Google, FB)" },
                { key: "usesCloudflare", label: "Cloudflare" },
                { key: "usesAws", label: "Amazon Web Services" },
              ].map(({ key, label }) => (
                <label key={key} className="flex items-center gap-2 p-3 rounded-lg border border-border/50 hover:bg-muted/50 cursor-pointer transition-colors">
                  <Checkbox
                    checked={data[key as keyof WizardData] as boolean}
                    onCheckedChange={(checked) => updateData({ [key]: checked })}
                  />
                  <span className="text-sm">{label}</span>
                </label>
              ))}
            </div>
            <div className="space-y-2">
              <Label htmlFor="otherServices">Other services</Label>
              <Input
                id="otherServices"
                value={data.otherServices}
                onChange={(e) => updateData({ otherServices: e.target.value })}
                placeholder="e.g., Intercom, HubSpot..."
              />
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Select regions where your users are located:</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "targetEU", label: "European Union (GDPR)", badge: "GDPR" },
                { key: "targetUS", label: "United States", badge: "CCPA" },
                { key: "targetUK", label: "United Kingdom", badge: "UK GDPR" },
                { key: "targetCA", label: "Canada", badge: "PIPEDA" },
                { key: "targetAU", label: "Australia", badge: "Privacy Act" },
                { key: "targetGlobal", label: "Global/All regions", badge: "All" },
              ].map(({ key, label, badge }) => (
                <label key={key} className="flex items-center justify-between p-3 rounded-lg border border-border/50 hover:bg-muted/50 cursor-pointer transition-colors">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={data[key as keyof WizardData] as boolean}
                      onCheckedChange={(checked) => updateData({ [key]: checked })}
                    />
                    <span className="text-sm">{label}</span>
                  </div>
                  <Badge variant="outline" className="text-xs">{badge}</Badge>
                </label>
              ))}
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6">
            {!generatedContent ? (
              <>
                <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                  <h4 className="font-medium">Summary</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Company</p>
                      <p className="font-medium">{data.companyName || "Not specified"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Website</p>
                      <p className="font-medium">{data.websiteUrl || "Not specified"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Data Collected</p>
                      <p className="font-medium">
                        {[
                          data.collectsEmail && "Email",
                          data.collectsName && "Name",
                          data.collectsPayment && "Payment",
                        ].filter(Boolean).join(", ") || "None selected"}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Target Regions</p>
                      <p className="font-medium">
                        {[
                          data.targetEU && "EU",
                          data.targetUS && "US",
                          data.targetUK && "UK",
                        ].filter(Boolean).join(", ") || "None selected"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="text-center space-y-4">
                  <div className="p-4 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 rounded-xl border border-blue-500/20">
                    <Sparkles className="h-10 w-10 text-blue-500 mx-auto mb-3" />
                    <h4 className="font-medium text-lg mb-1">Ready to Generate</h4>
                    <p className="text-sm text-muted-foreground">
                      Agent Lex will create customized legal documents based on your inputs.
                    </p>
                  </div>

                  <Button
                    onClick={generateDocuments}
                    disabled={generating || !data.companyName || !data.websiteUrl}
                    className="gap-2 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
                    size="lg"
                  >
                    {generating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <FileText className="h-4 w-4" />
                        Generate Documents
                      </>
                    )}
                  </Button>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                {[
                  { title: "Privacy Policy", content: generatedContent.privacyPolicy, filename: "privacy-policy.md" },
                  { title: "Terms of Service", content: generatedContent.termsOfService, filename: "terms-of-service.md" },
                  { title: "Cookie Policy", content: generatedContent.cookiePolicy, filename: "cookie-policy.md" },
                ].map(({ title, content, filename }) => (
                  <Card key={title} className="border-border/50">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">{title}</CardTitle>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => copyToClipboard(content, title)}
                          >
                            <Copy className="h-3 w-3 mr-1" />
                            Copy
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => downloadDocument(content, filename)}
                          >
                            <Download className="h-3 w-3 mr-1" />
                            Download
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-48 rounded-lg border bg-muted/30 p-3">
                        <pre className="text-xs whitespace-pre-wrap font-mono">{content}</pre>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                ))}

                <Button
                  variant="outline"
                  onClick={() => setGeneratedContent(null)}
                  className="w-full"
                >
                  Generate New Documents
                </Button>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Card className="border-blue-500/20 bg-gradient-to-br from-background to-blue-500/5">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-lg border border-blue-500/30">
            <FileText className="h-5 w-5 text-blue-500" />
          </div>
          <div>
            <CardTitle className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Legal Document Wizard
            </CardTitle>
            <CardDescription>Generate customized legal documents for your project</CardDescription>
          </div>
        </div>

        {/* Progress */}
        <div className="mt-4">
          <Progress value={(currentStep / 5) * 100} className="h-2" />
          <div className="flex justify-between mt-2">
            {STEPS.map((step) => (
              <div
                key={step.id}
                className={`flex flex-col items-center ${currentStep >= step.id ? "text-blue-500" : "text-muted-foreground"}`}
              >
                <step.icon className="h-4 w-4" />
                <span className="text-xs mt-1 hidden md:block">{step.title}</span>
              </div>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Step Title */}
        <div className="text-center pb-2 border-b border-border/50">
          <h3 className="font-medium">{STEPS[currentStep - 1].title}</h3>
          <p className="text-sm text-muted-foreground">{STEPS[currentStep - 1].description}</p>
        </div>

        {/* Step Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {renderStep()}
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex justify-between pt-4 border-t border-border/50">
          <Button
            variant="outline"
            onClick={prevStep}
            disabled={currentStep === 1}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>

          {currentStep < 5 ? (
            <Button onClick={nextStep} className="gap-2">
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : !generatedContent ? (
            <Button variant="ghost" disabled>
              <Check className="h-4 w-4 mr-2" />
              Complete
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
