import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Scale } from "lucide-react";
import { LexLegalLab } from "@/components/admin/LexLegalLab";

export default function LegalLab() {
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
              <span className="font-bold text-lg text-foreground">Agent Lex</span>
              <Badge variant="outline" className="border-blue-500/50 text-blue-500 text-xs">
                LEGAL
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <LexLegalLab />
      </main>
    </div>
  );
}
