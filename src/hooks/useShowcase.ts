import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface ShowcaseProject {
  id: string;
  project_id: string;
  user_id: string;
  tier: 'elite' | 'exceptional' | 'excellent' | 'quality';
  score: number;
  category: string | null;
  tags: string[];
  preview_image_url: string | null;
  builder_display_name: string | null;
  show_builder_name: boolean;
  upvotes: number;
  view_count: number;
  is_featured: boolean;
  featured_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined project data
  project?: {
    title: string;
    description: string | null;
    published_url: string | null;
    html_content: string | null;
  };
}

export interface BuilderLeaderboardEntry {
  user_id: string;
  builder_name: string | null;
  avatar_url: string | null;
  showcase_count: number;
  avg_score: number;
  total_upvotes: number;
  total_views: number;
  last_showcase_at: string;
}

export interface UseShowcaseReturn {
  showcases: ShowcaseProject[];
  leaderboard: BuilderLeaderboardEntry[];
  loading: boolean;
  error: string | null;
  enableShowcase: (projectId: string, score: number, tier: string, category?: string) => Promise<boolean>;
  disableShowcase: (projectId: string) => Promise<boolean>;
  upvoteShowcase: (showcaseId: string) => Promise<boolean>;
  incrementViewCount: (showcaseId: string) => Promise<void>;
  getShowcaseTier: (score: number) => 'elite' | 'exceptional' | 'excellent' | 'quality' | null;
  isEligibleForShowcase: (score: number) => boolean;
  fetchShowcases: (options?: { tier?: string; category?: string; featured?: boolean; limit?: number }) => Promise<void>;
  fetchLeaderboard: (limit?: number) => Promise<void>;
  getUserShowcases: () => Promise<ShowcaseProject[]>;
  checkProjectShowcaseStatus: (projectId: string) => Promise<ShowcaseProject | null>;
}

export const useShowcase = (): UseShowcaseReturn => {
  const { user } = useAuth();
  const [showcases, setShowcases] = useState<ShowcaseProject[]>([]);
  const [leaderboard, setLeaderboard] = useState<BuilderLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getShowcaseTier = (score: number): 'elite' | 'exceptional' | 'excellent' | 'quality' | null => {
    if (score >= 95) return 'elite';
    if (score >= 90) return 'exceptional';
    if (score >= 85) return 'excellent';
    if (score >= 80) return 'quality';
    return null;
  };

  const isEligibleForShowcase = (score: number): boolean => {
    return score >= 80;
  };

  const fetchShowcases = async (options?: { tier?: string; category?: string; featured?: boolean; limit?: number }) => {
    setLoading(true);
    setError(null);
    
    try {
      let query = supabase
        .from('project_showcases')
        .select(`
          *,
          project:projects (
            title,
            description,
            published_url,
            html_content
          )
        `)
        .order('score', { ascending: false });

      if (options?.tier) {
        query = query.eq('tier', options.tier);
      }
      if (options?.category) {
        query = query.eq('category', options.category);
      }
      if (options?.featured) {
        query = query.eq('is_featured', true);
      }
      if (options?.limit) {
        query = query.limit(options.limit);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) throw fetchError;
      setShowcases((data as unknown as ShowcaseProject[]) || []);
    } catch (err) {
      console.error('Error fetching showcases:', err);
      setError('Failed to fetch showcases');
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaderboard = async (limit = 10) => {
    try {
      const { data, error: fetchError } = await supabase
        .from('builder_leaderboard')
        .select('*')
        .limit(limit);

      if (fetchError) throw fetchError;
      setLeaderboard((data as BuilderLeaderboardEntry[]) || []);
    } catch (err) {
      console.error('Error fetching leaderboard:', err);
    }
  };

  const getUserShowcases = async (): Promise<ShowcaseProject[]> => {
    if (!user) return [];
    
    try {
      const { data, error: fetchError } = await supabase
        .from('project_showcases')
        .select(`
          *,
          project:projects (
            title,
            description,
            published_url,
            html_content
          )
        `)
        .eq('user_id', user.id);

      if (fetchError) throw fetchError;
      return (data as unknown as ShowcaseProject[]) || [];
    } catch (err) {
      console.error('Error fetching user showcases:', err);
      return [];
    }
  };

  const checkProjectShowcaseStatus = async (projectId: string): Promise<ShowcaseProject | null> => {
    try {
      const { data, error: fetchError } = await supabase
        .from('project_showcases')
        .select('*')
        .eq('project_id', projectId)
        .maybeSingle();

      if (fetchError) throw fetchError;
      return data as ShowcaseProject | null;
    } catch (err) {
      console.error('Error checking showcase status:', err);
      return null;
    }
  };

  const enableShowcase = async (projectId: string, score: number, tier: string, category?: string): Promise<boolean> => {
    if (!user) {
      toast.error('You must be logged in to showcase a project');
      return false;
    }

    const validTier = getShowcaseTier(score);
    if (!validTier) {
      toast.error('Project score is too low to showcase');
      return false;
    }

    try {
      // Get user's display name
      const { data: profile } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('user_id', user.id)
        .single();

      const { error: insertError } = await supabase
        .from('project_showcases')
        .upsert({
          project_id: projectId,
          user_id: user.id,
          tier: validTier,
          score,
          category: category || 'general',
          builder_display_name: profile?.display_name || null,
          show_builder_name: true,
        }, { onConflict: 'project_id' });

      if (insertError) throw insertError;

      toast.success('🎉 Project showcased!', {
        description: 'Your project is now visible to the community!',
      });
      
      return true;
    } catch (err) {
      console.error('Error enabling showcase:', err);
      toast.error('Failed to showcase project');
      return false;
    }
  };

  const disableShowcase = async (projectId: string): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error: deleteError } = await supabase
        .from('project_showcases')
        .delete()
        .eq('project_id', projectId)
        .eq('user_id', user.id);

      if (deleteError) throw deleteError;

      toast.success('Project removed from showcase');
      return true;
    } catch (err) {
      console.error('Error disabling showcase:', err);
      toast.error('Failed to remove from showcase');
      return false;
    }
  };

  const upvoteShowcase = async (showcaseId: string): Promise<boolean> => {
    if (!user) {
      toast.error('Sign in to upvote projects');
      return false;
    }

    try {
      // Direct increment using raw SQL approach
      const { data: current } = await supabase
        .from('project_showcases')
        .select('upvotes')
        .eq('id', showcaseId)
        .single();

      if (current) {
        await supabase
          .from('project_showcases')
          .update({ upvotes: (current.upvotes || 0) + 1 })
          .eq('id', showcaseId);
      }

      return true;
    } catch (err) {
      console.error('Error upvoting:', err);
      return false;
    }
  };

  const incrementViewCount = async (showcaseId: string): Promise<void> => {
    try {
      const { data: current } = await supabase
        .from('project_showcases')
        .select('view_count')
        .eq('id', showcaseId)
        .single();

      if (current) {
        await supabase
          .from('project_showcases')
          .update({ view_count: (current.view_count || 0) + 1 })
          .eq('id', showcaseId);
      }
    } catch (err) {
      // Silent fail for view counts
      console.error('Error incrementing view count:', err);
    }
  };

  return {
    showcases,
    leaderboard,
    loading,
    error,
    enableShowcase,
    disableShowcase,
    upvoteShowcase,
    incrementViewCount,
    getShowcaseTier,
    isEligibleForShowcase,
    fetchShowcases,
    fetchLeaderboard,
    getUserShowcases,
    checkProjectShowcaseStatus,
  };
};
