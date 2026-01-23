import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface CloudflareR2Usage {
  storageBytes: number;
  objectCount: number;
  operationsRead: number;
  operationsWrite: number;
  operationsDelete: number;
  bandwidthBytes: number;
}

interface CloudflareImagesUsage {
  stored: number;
  uniqueTransforms: number;
  delivered: number;
}

interface CloudflareCosts {
  r2StorageCost: number;
  r2OperationsCost: number;
  imagesCost: number;
  totalMonthly: number;
  currency: string;
}

interface CloudflareUsageData {
  r2: CloudflareR2Usage;
  images: CloudflareImagesUsage;
  costs: CloudflareCosts;
  periodStart: string;
  periodEnd: string;
  lastUpdated: string;
}

interface CloudflareUsageHistory {
  id: string;
  recorded_at: string;
  period_start: string;
  period_end: string;
  r2_storage_bytes: number;
  r2_object_count: number;
  r2_bandwidth_bytes: number;
  images_stored: number;
  images_delivered: number;
  estimated_cost_usd: number;
}

// Format bytes to human-readable
export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

// Format currency
export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(amount);
}

// Format number with thousands separator
export function formatNumber(num: number): string {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(2)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toLocaleString();
}

export function useCloudflareUsage() {
  return useQuery({
    queryKey: ["cloudflare-usage"],
    queryFn: async (): Promise<CloudflareUsageData | null> => {
      const { data, error } = await supabase.functions.invoke("cloudflare-analytics");

      if (error) {
        console.error("Error fetching Cloudflare usage:", error);
        return null;
      }

      return data as CloudflareUsageData;
    },
    staleTime: 1000 * 60 * 15, // 15 minutes
    // Only refetch when tab is visible - reduces cloud token consumption
    refetchInterval: typeof document !== 'undefined' && document.visibilityState === 'visible' ? 1000 * 60 * 15 : false,
  });
}

export function useCloudflareHistory(days = 30) {
  return useQuery({
    queryKey: ["cloudflare-history", days],
    queryFn: async (): Promise<CloudflareUsageHistory[]> => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
      const { data, error } = await supabase
        .from("cloudflare_usage_history")
        .select("*")
        .gte("period_start", startDate.toISOString().split("T")[0])
        .order("period_start", { ascending: true });

      if (error) {
        console.error("Error fetching Cloudflare history:", error);
        return [];
      }

      return data as CloudflareUsageHistory[];
    },
    staleTime: 1000 * 60 * 10,
  });
}

export function useCloudflareComparison() {
  const { data: cloudflareUsage } = useCloudflareUsage();

  // Calculate comparison with Supabase pricing
  const calculateComparison = () => {
    if (!cloudflareUsage) return null;

    const storageGB = cloudflareUsage.r2.storageBytes / (1024 * 1024 * 1024);
    const bandwidthGB = cloudflareUsage.r2.bandwidthBytes / (1024 * 1024 * 1024);

    // Supabase pricing estimates
    const supabaseCosts = {
      storage: storageGB * 0.021, // ~$0.021/GB
      egress: bandwidthGB * 0.09, // ~$0.09/GB egress
      total: 0,
    };
    supabaseCosts.total = supabaseCosts.storage + supabaseCosts.egress;

    // Cloudflare costs (already calculated)
    const cloudflareCosts = cloudflareUsage.costs.totalMonthly;

    return {
      supabase: supabaseCosts,
      cloudflare: cloudflareCosts,
      savings: supabaseCosts.total - cloudflareCosts,
      savingsPercent: supabaseCosts.total > 0 
        ? ((supabaseCosts.total - cloudflareCosts) / supabaseCosts.total) * 100 
        : 0,
    };
  };

  return {
    comparison: calculateComparison(),
    isLoading: !cloudflareUsage,
  };
}
