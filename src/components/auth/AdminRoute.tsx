import { ReactNode, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { toast } from "@/hooks/use-toast";
import { Shield, AlertTriangle } from "lucide-react";

interface AdminRouteProps {
  children: ReactNode;
}

/**
 * Protected route wrapper that enforces admin access.
 * 
 * SECURITY NOTE: This uses server-verified admin status via useAdminCheck hook,
 * which queries the user_roles table through RLS-protected endpoints.
 * The isVerifiedAdmin flag cannot be spoofed because it comes from the database.
 * 
 * All admin routes are additionally protected by:
 * 1. RLS policies on all database tables
 * 2. Authentication checks in edge functions
 * 3. The has_role() SECURITY DEFINER function for role verification
 */

export function AdminRoute({ children }: AdminRouteProps) {
  const { user, loading } = useAuth();
  const { isVerifiedAdmin, isChecking } = useAdminCheck();
  const navigate = useNavigate();

  useEffect(() => {
    // Wait for both auth and admin check to complete
    if (loading || isChecking) return;

    if (!user) {
      navigate("/auth");
      return;
    }

    // Use server-verified admin status, not client-side
    if (!isVerifiedAdmin) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to access this page.",
        variant: "destructive",
      });
      navigate("/dashboard");
    }
  }, [user, loading, isVerifiedAdmin, isChecking, navigate]);

  // Show loading while verifying
  if (loading || isChecking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Shield className="w-12 h-12 text-primary animate-pulse" />
          <p className="text-muted-foreground">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  // Block access if not verified admin
  if (!user || !isVerifiedAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <AlertTriangle className="w-12 h-12 text-destructive" />
          <p className="text-muted-foreground">Access denied. Redirecting...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
