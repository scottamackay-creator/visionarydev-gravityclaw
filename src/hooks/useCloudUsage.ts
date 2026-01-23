import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscriptionLimits } from "@/hooks/useSubscriptionLimits";

interface UsageMetric {
  used: number;
  limit: number;
  percentage: number;
  formatted: string;
}

interface CloudUsage {
  bandwidth: UsageMetric;
  storage: UsageMetric;
  buildMinutes: UsageMetric;
  edgeCalls: UsageMetric;
  hostedSites: UsageMetric;
  customDomains: UsageMetric;
  isNearLimit: boolean;
  warnings: string[];
  isLoading: boolean;
  error: Error | null;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return num.toString();
}

export function useCloudUsage(): CloudUsage {
  const { user } = useAuth();
  const limits = useSubscriptionLimits();

  const { data, isLoading, error } = useQuery({
    queryKey: ["cloud-usage", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;

      // Get current period
      const now = new Date();
      const periodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];

      // Fetch cloud usage for current period
      const { data: usage } = await supabase
        .from("cloud_usage")
        .select("bandwidth_bytes, edge_function_calls, build_minutes, storage_bytes")
        .eq("user_id", user.id)
        .eq("period_start", periodStart)
        .maybeSingle();

      // Fetch hosted sites count using admin_projects for now
      // (The projects table has type depth issues)
      const { data: sitesData } = await supabase
        .from("admin_projects")
        .select("id")
        .eq("admin_id", user.id)
        .eq("is_published", true);

      // Fetch custom domains count from admin_projects
      const { data: domainsData } = await supabase
        .from("admin_projects")
        .select("id")
        .eq("admin_id", user.id)
        .not("custom_domain", "is", null);

      return {
        bandwidthBytes: usage?.bandwidth_bytes || 0,
        edgeFunctionCalls: usage?.edge_function_calls || 0,
        buildMinutes: usage?.build_minutes || 0,
        storageBytes: usage?.storage_bytes || 0,
        hostedSites: sitesData?.length || 0,
        customDomains: domainsData?.length || 0,
      };
    },
    enabled: !!user?.id,
    // Only refetch when tab is visible - reduces cloud token consumption
    refetchInterval: typeof document !== 'undefined' && document.visibilityState === 'visible' ? 300000 : false,
  });

  const createMetric = (
    used: number,
    limit: number,
    formatter: (n: number) => string = formatNumber
  ): UsageMetric => {
    const percentage = limit === Infinity ? 0 : Math.min((used / limit) * 100, 100);
    return {
      used,
      limit,
      percentage,
      formatted: `${formatter(used)} / ${limit === Infinity ? "∞" : formatter(limit)}`,
    };
  };

  const warnings: string[] = [];

  const bandwidth = createMetric(
    (data?.bandwidthBytes || 0) / (1024 * 1024 * 1024), // Convert to GB
    limits.bandwidthGB,
    (n) => n.toFixed(2) + " GB"
  );

  const storage = createMetric(
    (data?.storageBytes || 0) / (1024 * 1024 * 1024), // Convert to GB
    limits.storageGB,
    (n) => n.toFixed(2) + " GB"
  );

  const buildMinutes = createMetric(data?.buildMinutes || 0, limits.buildMinutes);

  const edgeCalls = createMetric(
    data?.edgeFunctionCalls || 0,
    limits.edgeFunctionCalls,
    formatNumber
  );

  const hostedSitesUsed = typeof data?.hostedSites === 'number' ? data.hostedSites : 0;
  const hostedSites = createMetric(hostedSitesUsed, limits.hostedSites);

  const domainsUsed = typeof data?.customDomains === 'number' ? data.customDomains : 0;
  const customDomains = createMetric(domainsUsed, limits.customDomains);

  // Generate warnings
  if (bandwidth.percentage >= 80) warnings.push("Bandwidth usage is above 80%");
  if (storage.percentage >= 80) warnings.push("Storage usage is above 80%");
  if (buildMinutes.percentage >= 80) warnings.push("Build minutes usage is above 80%");
  if (edgeCalls.percentage >= 80) warnings.push("Edge function calls above 80%");
  if (hostedSites.percentage >= 90) warnings.push("Approaching hosted sites limit");

  const isNearLimit = warnings.length > 0;

  return {
    bandwidth,
    storage,
    buildMinutes,
    edgeCalls,
    hostedSites,
    customDomains,
    isNearLimit,
    warnings,
    isLoading,
    error: error as Error | null,
  };
}
