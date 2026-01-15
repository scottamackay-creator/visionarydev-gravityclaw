import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface CommunityPost {
  id: string;
  author_id: string;
  type: 'discussion' | 'showcase' | 'question' | 'tutorial' | 'announcement';
  title: string;
  content: string;
  tags: string[] | null;
  project_id: string | null;
  thumbnail_url: string | null;
  upvotes: number;
  view_count: number;
  comment_count: number;
  is_pinned: boolean;
  is_solved: boolean;
  created_at: string;
  updated_at: string;
}

export interface CommunityComment {
  id: string;
  post_id: string;
  author_id: string;
  parent_id: string | null;
  content: string;
  upvotes: number;
  is_solution: boolean;
  created_at: string;
}

export type PostType = 'all' | 'discussion' | 'showcase' | 'question' | 'tutorial' | 'announcement';
export type SortBy = 'recent' | 'popular' | 'trending';

export function useCommunity() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<PostType>('all');
  const [sortBy, setSortBy] = useState<SortBy>('recent');

  useEffect(() => {
    fetchPosts();
  }, [filter, sortBy]);

  async function fetchPosts() {
    setLoading(true);
    try {
      let query = supabase
        .from('community_posts')
        .select('*');

      if (filter !== 'all') {
        query = query.eq('type', filter);
      }

      if (sortBy === 'recent') {
        query = query.order('created_at', { ascending: false });
      } else if (sortBy === 'popular') {
        query = query.order('upvotes', { ascending: false });
      } else if (sortBy === 'trending') {
        query = query.order('view_count', { ascending: false });
      }

      const { data, error } = await query.limit(50);

      if (error) throw error;
      setPosts((data || []) as CommunityPost[]);
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  }

  async function createPost(post: {
    type: string;
    title: string;
    content: string;
    tags?: string[];
    project_id?: string;
    thumbnail_url?: string;
  }) {
    if (!user) {
      toast.error('Please sign in to create a post');
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('community_posts')
        .insert({
          author_id: user.id,
          ...post,
        })
        .select()
        .single();

      if (error) throw error;

      toast.success('Post created successfully!');
      await fetchPosts();
      return data;
    } catch (error) {
      console.error('Error creating post:', error);
      toast.error('Failed to create post');
      return null;
    }
  }

  async function upvotePost(postId: string) {
    if (!user) {
      toast.error('Please sign in to upvote');
      return;
    }

    try {
      // Check if already upvoted
      const { data: existing } = await supabase
        .from('community_upvotes')
        .select('id')
        .eq('user_id', user.id)
        .eq('post_id', postId)
        .maybeSingle();

      if (existing) {
        // Remove upvote
        await supabase
          .from('community_upvotes')
          .delete()
          .eq('id', existing.id);

        await supabase
          .from('community_posts')
          .update({ upvotes: posts.find(p => p.id === postId)!.upvotes - 1 })
          .eq('id', postId);
      } else {
        // Add upvote
        await supabase
          .from('community_upvotes')
          .insert({ user_id: user.id, post_id: postId });

        await supabase
          .from('community_posts')
          .update({ upvotes: posts.find(p => p.id === postId)!.upvotes + 1 })
          .eq('id', postId);
      }

      await fetchPosts();
    } catch (error) {
      console.error('Error upvoting:', error);
    }
  }

  async function getComments(postId: string): Promise<CommunityComment[]> {
    try {
      const { data, error } = await supabase
        .from('community_comments')
        .select('*')
        .eq('post_id', postId)
        .order('created_at');

      if (error) throw error;
      return (data || []) as CommunityComment[];
    } catch (error) {
      console.error('Error fetching comments:', error);
      return [];
    }
  }

  async function addComment(postId: string, content: string, parentId?: string) {
    if (!user) {
      toast.error('Please sign in to comment');
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('community_comments')
        .insert({
          post_id: postId,
          author_id: user.id,
          content,
          parent_id: parentId || null,
        })
        .select()
        .single();

      if (error) throw error;

      // Update comment count
      const post = posts.find(p => p.id === postId);
      if (post) {
        await supabase
          .from('community_posts')
          .update({ comment_count: post.comment_count + 1 })
          .eq('id', postId);
      }

      toast.success('Comment added!');
      return data;
    } catch (error) {
      console.error('Error adding comment:', error);
      toast.error('Failed to add comment');
      return null;
    }
  }

  const stats = {
    totalPosts: posts.length,
    discussions: posts.filter(p => p.type === 'discussion').length,
    showcases: posts.filter(p => p.type === 'showcase').length,
    questions: posts.filter(p => p.type === 'question').length,
  };

  return {
    posts,
    loading,
    filter,
    setFilter,
    sortBy,
    setSortBy,
    stats,
    createPost,
    upvotePost,
    getComments,
    addComment,
    refetch: fetchPosts,
  };
}
