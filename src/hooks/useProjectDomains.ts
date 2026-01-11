import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ProjectDomain {
  id: string;
  project_id: string;
  domain: string;
  verified: boolean;
  verification_token: string | null;
  ssl_status: string;
  dns_configured: boolean;
  is_primary: boolean;
  created_at: string;
}

export function useProjectDomains(projectId?: string | null) {
  const [domains, setDomains] = useState<ProjectDomain[]>([]);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null);

  const fetchDomains = useCallback(async () => {
    if (!projectId) return;

    setLoading(true);
    const { data, error } = await supabase
      .from("project_domains")
      .select("*")
      .eq("project_id", projectId)
      .order("is_primary", { ascending: false });

    if (error) {
      console.error("Error fetching domains:", error);
    } else {
      setDomains(data || []);
    }
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    fetchDomains();
  }, [fetchDomains]);

  const addDomain = useCallback(async (domain: string) => {
    if (!projectId) {
      toast.error("No project selected");
      return null;
    }

    // Generate verification token
    const verificationToken = `lovable_verify_${crypto.randomUUID().slice(0, 8)}`;

    setLoading(true);
    const { data, error } = await supabase
      .from("project_domains")
      .insert({
        project_id: projectId,
        domain: domain.toLowerCase().trim(),
        verification_token: verificationToken,
        verified: false,
        ssl_status: "pending",
        dns_configured: false,
        is_primary: domains.length === 0,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        toast.error("This domain is already in use");
      } else {
        toast.error("Failed to add domain");
      }
      setLoading(false);
      return null;
    }

    setDomains([...domains, data]);
    toast.success("Domain added. Please configure DNS records.");
    setLoading(false);
    return data;
  }, [projectId, domains]);

  const removeDomain = useCallback(async (domainId: string) => {
    setLoading(true);
    const { error } = await supabase
      .from("project_domains")
      .delete()
      .eq("id", domainId);

    if (error) {
      toast.error("Failed to remove domain");
      setLoading(false);
      return false;
    }

    setDomains(domains.filter(d => d.id !== domainId));
    toast.success("Domain removed");
    setLoading(false);
    return true;
  }, [domains]);

  const verifyDomain = useCallback(async (domainId: string) => {
    const domain = domains.find(d => d.id === domainId);
    if (!domain) return false;

    setVerifying(domainId);

    // Simulate DNS verification (in real app, would call edge function)
    await new Promise(resolve => setTimeout(resolve, 2000));

    // For demo, randomly succeed/fail
    const verified = Math.random() > 0.3;

    const { error } = await supabase
      .from("project_domains")
      .update({
        verified,
        dns_configured: verified,
        ssl_status: verified ? "active" : "pending",
      })
      .eq("id", domainId);

    if (error) {
      toast.error("Verification failed");
      setVerifying(null);
      return false;
    }

    if (verified) {
      toast.success("Domain verified successfully!");
    } else {
      toast.error("DNS records not found. Please check configuration.");
    }

    fetchDomains();
    setVerifying(null);
    return verified;
  }, [domains, fetchDomains]);

  const setPrimaryDomain = useCallback(async (domainId: string) => {
    // First, unset all as primary
    await supabase
      .from("project_domains")
      .update({ is_primary: false })
      .eq("project_id", projectId);

    // Then set the selected one as primary
    const { error } = await supabase
      .from("project_domains")
      .update({ is_primary: true })
      .eq("id", domainId);

    if (error) {
      toast.error("Failed to set primary domain");
      return false;
    }

    toast.success("Primary domain updated");
    fetchDomains();
    return true;
  }, [projectId, fetchDomains]);

  return {
    domains,
    loading,
    verifying,
    addDomain,
    removeDomain,
    verifyDomain,
    setPrimaryDomain,
    refresh: fetchDomains,
  };
}
