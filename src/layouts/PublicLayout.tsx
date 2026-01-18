import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface PublicLayoutProps {
  children: ReactNode;
  /** Make header transparent (for hero sections) */
  transparentHeader?: boolean;
}

export function PublicLayout({ children, transparentHeader = false }: PublicLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      {/* Public Navigation */}
      <nav className={`fixed top-0 left-0 right-0 z-50 border-b transition-colors ${
        transparentHeader 
          ? "bg-transparent border-transparent" 
          : "bg-background/80 backdrop-blur-md border-border"
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-lg">
                <span className="text-primary-foreground font-bold text-lg">V</span>
              </div>
              <span className="font-bold text-xl text-foreground">VisionaryDev.Pro</span>
            </Link>

            {/* Navigation Links */}
            <div className="flex items-center gap-2 sm:gap-3">
              <Link to="/agents" className="hidden sm:block">
                <Button variant="ghost" size="sm">AI Team</Button>
              </Link>
              <Link to="/marketplace" className="hidden sm:block">
                <Button variant="ghost" size="sm">Templates</Button>
              </Link>
              <Link to="/pricing">
                <Button variant="ghost" size="sm">Pricing</Button>
              </Link>
              
              <LanguageSwitcher />
              <ThemeToggle />
              
              <Link to="/auth">
                <Button variant="ghost" size="sm">Sign In</Button>
              </Link>
              <Link to="/auth">
                <Button size="sm" className="bg-primary hover:bg-primary/90">
                  Get Started
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main>{children}</main>
    </div>
  );
}
