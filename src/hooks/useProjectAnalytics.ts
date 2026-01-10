import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface DailyAnalytics {
  date: string;
  views: number;
  uniqueVisitors: number;
  avgTimeOnPage: number;
  bounceRate: number | null;
  pageLoadTime: number | null;
  assetSizeBytes: number | null;
}

interface AnalyticsSummary {
  totalViews: number;
  totalVisitors: number;
  avgLoadTime: number;
  totalAssetSize: number;
  trend: "up" | "down" | "stable";
  trendPercent: number;
}

export function useProjectAnalytics(projectId?: string) {
  const [dailyAnalytics, setDailyAnalytics] = useState<DailyAnalytics[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchAnalytics = useCallback(async (days: number = 30) => {
    if (!projectId) return;

    setLoading(true);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const { data, error } = await supabase
      .from("project_analytics")
      .select("*")
      .eq("project_id", projectId)
      .gte("date", startDate.toISOString().split("T")[0])
      .order("date", { ascending: true });

    if (error) {
      console.error("Error fetching analytics:", error);
      setLoading(false);
      return;
    }

    const formatted: DailyAnalytics[] = (data || []).map((d) => ({
      date: d.date,
      views: d.views || 0,
      uniqueVisitors: d.unique_visitors || 0,
      avgTimeOnPage: d.avg_time_on_page || 0,
      bounceRate: d.bounce_rate,
      pageLoadTime: d.page_load_time,
      assetSizeBytes: d.asset_size_bytes,
    }));

    setDailyAnalytics(formatted);

    // Calculate summary
    if (formatted.length > 0) {
      const totalViews = formatted.reduce((sum, d) => sum + d.views, 0);
      const totalVisitors = formatted.reduce((sum, d) => sum + d.uniqueVisitors, 0);
      
      const loadTimes = formatted.filter((d) => d.pageLoadTime !== null);
      const avgLoadTime = loadTimes.length > 0
        ? loadTimes.reduce((sum, d) => sum + (d.pageLoadTime || 0), 0) / loadTimes.length
        : 0;
      
      const latestAssetSize = formatted[formatted.length - 1]?.assetSizeBytes || 0;

      // Calculate trend (compare last 7 days to previous 7)
      const recentViews = formatted.slice(-7).reduce((sum, d) => sum + d.views, 0);
      const previousViews = formatted.slice(-14, -7).reduce((sum, d) => sum + d.views, 0);
      
      let trend: "up" | "down" | "stable" = "stable";
      let trendPercent = 0;
      
      if (previousViews > 0) {
        trendPercent = Math.round(((recentViews - previousViews) / previousViews) * 100);
        if (trendPercent > 5) trend = "up";
        else if (trendPercent < -5) trend = "down";
      }

      setSummary({
        totalViews,
        totalVisitors,
        avgLoadTime: Math.round(avgLoadTime),
        totalAssetSize: latestAssetSize,
        trend,
        trendPercent: Math.abs(trendPercent),
      });
    }

    setLoading(false);
  }, [projectId]);

  // Record a page view (called when published project is viewed)
  const recordView = useCallback(async (
    projectId: string,
    loadTime?: number,
    assetSize?: number
  ) => {
    const today = new Date().toISOString().split("T")[0];

    // Try to update existing record, or insert new
    const { data: existing } = await supabase
      .from("project_analytics")
      .select("id, views, unique_visitors")
      .eq("project_id", projectId)
      .eq("date", today)
      .single();

    if (existing) {
      await supabase
        .from("project_analytics")
        .update({
          views: existing.views + 1,
          page_load_time: loadTime,
          asset_size_bytes: assetSize,
        })
        .eq("id", existing.id);
    } else {
      await supabase
        .from("project_analytics")
        .insert({
          project_id: projectId,
          date: today,
          views: 1,
          unique_visitors: 1,
          page_load_time: loadTime,
          asset_size_bytes: assetSize,
        });
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return {
    dailyAnalytics,
    summary,
    loading,
    fetchAnalytics,
    recordView,
  };
}
