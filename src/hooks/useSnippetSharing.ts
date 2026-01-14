import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type SnippetVisibility = 'private' | 'team' | 'public';

export interface ShareSettings {
  visibility: SnippetVisibility;
  sharedWith: string[];
  allowDuplicate: boolean;
  allowEdit: boolean;
}

export interface ShareLink {
  id: string;
  shareToken: string;
  allowDuplicate: boolean;
  allowEdit: boolean;
  expiresAt?: string;
  viewCount: number;
}

export function useSnippetSharing(snippetId: string) {
  const [shareSettings, setShareSettings] = useState<ShareSettings | null>(null);
  const [shareLink, setShareLink] = useState<ShareLink | null>(null);
  const [loading, setLoading] = useState(false);
  
  const fetchShareSettings = useCallback(async () => {
    if (!snippetId) return;
    
    setLoading(true);
    try {
      // Fetch snippet settings
      const { data: snippet, error: snippetError } = await supabase
        .from('code_snippets')
        .select('is_public, shared_with')
        .eq('id', snippetId)
        .single();
      
      if (snippetError) throw snippetError;
      
      // Fetch share link if exists
      const { data: link } = await supabase
        .from('snippet_share_links')
        .select('*')
        .eq('snippet_id', snippetId)
        .single();
      
      let visibility: SnippetVisibility = 'private';
      if (snippet.is_public) {
        visibility = 'public';
      } else if (snippet.shared_with?.length > 0) {
        visibility = 'team';
      }
      
      setShareSettings({
        visibility,
        sharedWith: snippet.shared_with || [],
        allowDuplicate: link?.allow_duplicate ?? true,
        allowEdit: link?.allow_edit ?? false,
      });
      
      if (link) {
        setShareLink({
          id: link.id,
          shareToken: link.share_token,
          allowDuplicate: link.allow_duplicate,
          allowEdit: link.allow_edit,
          expiresAt: link.expires_at,
          viewCount: link.view_count,
        });
      }
    } catch (err) {
      console.error('Failed to fetch share settings:', err);
    } finally {
      setLoading(false);
    }
  }, [snippetId]);
  
  const updateVisibility = useCallback(async (visibility: SnippetVisibility): Promise<void> => {
    try {
      const updates: Record<string, unknown> = {
        is_public: visibility === 'public',
      };
      
      if (visibility === 'private') {
        updates.shared_with = [];
      }
      
      const { error } = await supabase
        .from('code_snippets')
        .update(updates)
        .eq('id', snippetId);
      
      if (error) throw error;
      
      setShareSettings(prev => prev ? { ...prev, visibility } : null);
      toast.success('Visibility updated');
    } catch (err) {
      console.error('Failed to update visibility:', err);
      toast.error('Failed to update visibility');
    }
  }, [snippetId]);
  
  const addSharedUser = useCallback(async (userId: string): Promise<void> => {
    if (!shareSettings) return;
    
    try {
      const newSharedWith = [...shareSettings.sharedWith, userId];
      
      const { error } = await supabase
        .from('code_snippets')
        .update({ shared_with: newSharedWith })
        .eq('id', snippetId);
      
      if (error) throw error;
      
      setShareSettings(prev => prev ? { ...prev, sharedWith: newSharedWith } : null);
      toast.success('User added');
    } catch (err) {
      console.error('Failed to add user:', err);
      toast.error('Failed to add user');
    }
  }, [snippetId, shareSettings]);
  
  const removeSharedUser = useCallback(async (userId: string): Promise<void> => {
    if (!shareSettings) return;
    
    try {
      const newSharedWith = shareSettings.sharedWith.filter(id => id !== userId);
      
      const { error } = await supabase
        .from('code_snippets')
        .update({ shared_with: newSharedWith })
        .eq('id', snippetId);
      
      if (error) throw error;
      
      setShareSettings(prev => prev ? { ...prev, sharedWith: newSharedWith } : null);
      toast.success('User removed');
    } catch (err) {
      console.error('Failed to remove user:', err);
      toast.error('Failed to remove user');
    }
  }, [snippetId, shareSettings]);
  
  const generateShareLink = useCallback(async (): Promise<string> => {
    try {
      // Check if link exists
      if (shareLink) {
        return `${window.location.origin}/snippet/${shareLink.shareToken}`;
      }
      
      // Create new link
      const { data, error } = await supabase
        .from('snippet_share_links')
        .insert({
          snippet_id: snippetId,
          allow_duplicate: true,
          allow_edit: false,
        })
        .select()
        .single();
      
      if (error) throw error;
      
      const newLink: ShareLink = {
        id: data.id,
        shareToken: data.share_token,
        allowDuplicate: data.allow_duplicate,
        allowEdit: data.allow_edit,
        viewCount: 0,
      };
      
      setShareLink(newLink);
      
      return `${window.location.origin}/snippet/${newLink.shareToken}`;
    } catch (err) {
      console.error('Failed to generate share link:', err);
      toast.error('Failed to generate link');
      return '';
    }
  }, [snippetId, shareLink]);
  
  const revokeShareLink = useCallback(async (): Promise<void> => {
    if (!shareLink) return;
    
    try {
      const { error } = await supabase
        .from('snippet_share_links')
        .delete()
        .eq('id', shareLink.id);
      
      if (error) throw error;
      
      setShareLink(null);
      toast.success('Share link revoked');
    } catch (err) {
      console.error('Failed to revoke link:', err);
      toast.error('Failed to revoke link');
    }
  }, [shareLink]);
  
  const copyShareLink = useCallback(async (): Promise<void> => {
    const link = await generateShareLink();
    if (link) {
      await navigator.clipboard.writeText(link);
      toast.success('Link copied to clipboard');
    }
  }, [generateShareLink]);
  
  return {
    shareSettings,
    shareLink,
    loading,
    fetchShareSettings,
    updateVisibility,
    addSharedUser,
    removeSharedUser,
    generateShareLink,
    revokeShareLink,
    copyShareLink,
  };
}
