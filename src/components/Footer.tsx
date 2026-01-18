import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { PoweredByGrok } from "@/components/ui/PoweredByGrok";

export const Footer = forwardRef<HTMLElement>((_, ref) => {
  const { user } = useAuth();
  
  return (
    <footer ref={ref} className="border-t border-border bg-muted/50">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-xs">V</span>
            </div>
            <span className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} VisionaryDev.Pro. All rights reserved.
            </span>
            <PoweredByGrok className="hidden sm:flex ml-2" />
          </div>
          
          <nav className="flex items-center gap-4 sm:gap-6 flex-wrap justify-center sm:justify-end">
            {user ? (
              <>
                <Link 
                  to="/dashboard" 
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  Dashboard
                </Link>
                <Link 
                  to="/account" 
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  Account
                </Link>
              </>
            ) : (
              <Link 
                to="/auth" 
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                Get Started
              </Link>
            )}
            <Link 
              to="/agents" 
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              AI Team
            </Link>
            <Link 
              to="/tutorials" 
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              Tutorials
            </Link>
            <Link 
              to="/community" 
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              Community
            </Link>
            <Link 
              to="/showcase" 
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              Showcase
            </Link>
            <Link 
              to="/marketplace" 
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              Templates
            </Link>
            <Link 
              to="/pricing" 
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              Pricing
            </Link>
            <Link 
              to="/terms" 
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              Terms
            </Link>
            <Link 
              to="/privacy" 
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              Privacy
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
});

Footer.displayName = "Footer";
