import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface UseSiteNameOptions {
  projectId: string | null;
}

export function useSiteName({ projectId }: UseSiteNameOptions) {
  const [siteName, setSiteName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);

  // Load current site_name when projectId changes
  useEffect(() => {
    if (!projectId) {
      setSiteName(null);
      return;
    }

    const loadSiteName = async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("site_name")
        .eq("id", projectId)
        .single();

      if (!error && data) {
        setSiteName(data.site_name);
      }
    };

    loadSiteName();
  }, [projectId]);

  // Validate site name format
  const validateFormat = (name: string): { valid: boolean; error?: string } => {
    if (name.length < 3) {
      return { valid: false, error: "Must be at least 3 characters" };
    }
    if (name.length > 50) {
      return { valid: false, error: "Must be 50 characters or less" };
    }
    if (!/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(name) && !/^[a-z0-9]{3}$/.test(name)) {
      return { 
        valid: false, 
        error: "Use lowercase letters, numbers, and hyphens. Cannot start or end with hyphen." 
      };
    }
    if (/--/.test(name)) {
      return { valid: false, error: "Cannot contain consecutive hyphens" };
    }
    return { valid: true };
  };

  // Check if site name is available
  const checkAvailability = async (name: string): Promise<boolean> => {
    if (!name) return false;
    
    const validation = validateFormat(name);
    if (!validation.valid) {
      setAvailable(false);
      return false;
    }

    setChecking(true);
    try {
      const { data, error } = await supabase
        .from("projects")
        .select("id")
        .eq("site_name", name.toLowerCase())
        .neq("id", projectId || "")
        .maybeSingle();

      const isAvailable = !error && !data;
      setAvailable(isAvailable);
      return isAvailable;
    } catch {
      setAvailable(null);
      return false;
    } finally {
      setChecking(false);
    }
  };

  // Update site name
  const updateSiteName = async (newName: string): Promise<boolean> => {
    if (!projectId) {
      toast.error("No project selected");
      return false;
    }

    const validation = validateFormat(newName);
    if (!validation.valid) {
      toast.error(validation.error);
      return false;
    }

    setLoading(true);
    try {
      // Check availability first
      const isAvailable = await checkAvailability(newName);
      if (!isAvailable) {
        toast.error("This subdomain is already taken");
        return false;
      }

      const { error } = await supabase
        .from("projects")
        .update({ site_name: newName.toLowerCase() })
        .eq("id", projectId);

      if (error) {
        if (error.code === "23505") {
          toast.error("This subdomain is already taken");
        } else {
          toast.error("Failed to update subdomain");
        }
        return false;
      }

      setSiteName(newName.toLowerCase());
      toast.success("Subdomain updated successfully");
      return true;
    } catch {
      toast.error("Failed to update subdomain");
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Generate a suggested site name from project title
  const generateFromTitle = (title: string): string => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "my-site";
  };

  // Get the full subdomain URL
  const getSubdomainUrl = (name?: string): string => {
    const subdomain = name || siteName;
    if (!subdomain) return "";
    // This domain should be configured in your environment
    const baseDomain = import.meta.env.VITE_SUBDOMAIN_BASE_DOMAIN || "visionarydev.pro";
    return `https://${subdomain}.${baseDomain}`;
  };

  return {
    siteName,
    loading,
    checking,
    available,
    validateFormat,
    checkAvailability,
    updateSiteName,
    generateFromTitle,
    getSubdomainUrl,
  };
}
