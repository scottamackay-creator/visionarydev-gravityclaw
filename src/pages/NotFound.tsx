import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Home, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

const NotFound = () => {
  const location = useLocation();
  const { isAdmin } = useAuth();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  // Suggest relevant pages based on URL pattern
  const getSuggestions = () => {
    const path = location.pathname.toLowerCase();
    
    // Only suggest admin routes to verified admins
    if (path.includes('admin')) {
      if (isAdmin) {
        return [
          { to: '/admin', label: 'Admin Dashboard' },
          { to: '/dashboard', label: 'User Dashboard' },
        ];
      }
      // Non-admins get generic suggestions - no admin hints
      return [
        { to: '/', label: 'Home' },
        { to: '/dashboard', label: 'Dashboard' },
      ];
    }
    if (path.includes('chat') || path.includes('project')) {
      return [
        { to: '/dashboard', label: 'Dashboard' },
        { to: '/chat', label: 'New Chat' },
      ];
    }
    return [
      { to: '/', label: 'Home' },
      { to: '/dashboard', label: 'Dashboard' },
    ];
  };

  const suggestions = getSuggestions();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center max-w-md px-4">
        <div className="mb-6">
          <span className="text-8xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            404
          </span>
        </div>
        <h1 className="mb-2 text-2xl font-semibold text-foreground">Page not found</h1>
        <p className="mb-6 text-muted-foreground">
          The page <code className="px-1.5 py-0.5 rounded bg-muted text-sm">{location.pathname}</code> doesn't exist.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button asChild variant="default">
            <Link to="/" className="gap-2">
              <Home className="h-4 w-4" />
              Go Home
            </Link>
          </Button>
          <Button asChild variant="outline" onClick={() => window.history.back()}>
            <button className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Go Back
            </button>
          </Button>
        </div>

        {suggestions.length > 0 && (
          <div className="mt-8 pt-6 border-t border-border">
            <p className="text-sm text-muted-foreground mb-3">Try these instead:</p>
            <div className="flex flex-wrap justify-center gap-2">
              {suggestions.map((s) => (
                <Link
                  key={s.to}
                  to={s.to}
                  className="text-sm px-3 py-1.5 rounded-full bg-muted hover:bg-accent transition-colors"
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotFound;
