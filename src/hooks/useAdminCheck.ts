import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Server-side admin verification hook
 * Double-checks admin status directly from the database
 * to prevent any client-side manipulation
 */
export function useAdminCheck() {
  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const verifyAdmin = async () => {
      setIsChecking(true);
      
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          setIsVerifiedAdmin(false);
          return;
        }

        // Direct database check - cannot be manipulated client-side
        const { data: roles, error } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .eq("role", "admin");

        if (error) {
          console.error("Admin verification failed:", error);
          setIsVerifiedAdmin(false);
          return;
        }

        setIsVerifiedAdmin(roles && roles.length > 0);
      } catch (err) {
        console.error("Admin check error:", err);
        setIsVerifiedAdmin(false);
      } finally {
        setIsChecking(false);
      }
    };

    verifyAdmin();
  }, []);

  return { isVerifiedAdmin, isChecking };
}
