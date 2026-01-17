import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Scale } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ComplianceOverview } from "@/components/admin/ComplianceOverview";
import { PolicyWizard } from "@/components/admin/PolicyWizard";
import { LexSecretLab } from "@/components/admin/LexSecretLab";
import { BarChart3, FileText, Sparkles } from "lucide-react";

export default function ComplianceDashboard() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/90 backdrop-blur-md border-b border-blue-500/20">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/admin" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Admin
            </Link>
            <span className="text-blue-500">/</span>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-500/50 flex items-center justify-center">
                <Scale className="w-4 h-4 text-blue-500" />
              </div>
              <span className="font-bold text-lg text-foreground">Compliance Center</span>
              <Badge variant="outline" className="border-blue-500/50 text-blue-500 text-xs">
                LEX
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="overview" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="wizard" className="gap-2">
              <FileText className="h-4 w-4" />
              Policy Wizard
            </TabsTrigger>
            <TabsTrigger value="lab" className="gap-2">
              <Sparkles className="h-4 w-4" />
              Secret Lab
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <ComplianceOverview />
          </TabsContent>

          <TabsContent value="wizard">
            <PolicyWizard />
          </TabsContent>

          <TabsContent value="lab">
            <LexSecretLab />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
