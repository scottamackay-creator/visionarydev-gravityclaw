import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface CodeSnippet {
  id: string;
  name: string;
  description?: string;
  code: string;
  language: 'html' | 'css' | 'javascript';
  tags: string[];
  category: string;
  isFavorite: boolean;
  usageCount: number;
  lastUsedAt?: string;
  createdAt: string;
  updatedAt: string;
  isPublic: boolean;
  sharedWith: string[];
}

export interface CreateSnippetInput {
  name: string;
  description?: string;
  code: string;
  language?: 'html' | 'css' | 'javascript';
  tags?: string[];
  category?: string;
}

export interface SnippetFilters {
  language?: string;
  category?: string;
  tags?: string[];
  favoritesOnly?: boolean;
  publicOnly?: boolean;
  sharedWithMe?: boolean;
}

export function useCodeSnippets() {
  const { user } = useAuth();
  const [snippets, setSnippets] = useState<CodeSnippet[]>([]);
  const [loading, setLoading] = useState(false);
  const [allTags, setAllTags] = useState<string[]>([]);
  
  const fetchSnippets = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('code_snippets')
        .select('*')
        .or(`user_id.eq.${user.id},is_public.eq.true,shared_with.cs.{${user.id}}`)
        .order('updated_at', { ascending: false });
      
      if (error) throw error;
      
      const mapped: CodeSnippet[] = (data || []).map(s => ({
        id: s.id,
        name: s.name,
        description: s.description || undefined,
        code: s.code,
        language: s.language as 'html' | 'css' | 'javascript',
        tags: s.tags || [],
        category: s.category || 'general',
        isFavorite: s.is_favorite || false,
        usageCount: s.usage_count || 0,
        lastUsedAt: s.last_used_at || undefined,
        createdAt: s.created_at,
        updatedAt: s.updated_at,
        isPublic: s.is_public || false,
        sharedWith: s.shared_with || [],
      }));
      
      setSnippets(mapped);
      
      // Extract unique tags
      const tags = new Set<string>();
      mapped.forEach(s => s.tags.forEach(t => tags.add(t)));
      setAllTags(Array.from(tags).sort());
    } catch (err) {
      console.error('Failed to fetch snippets:', err);
      toast.error('Failed to load snippets');
    } finally {
      setLoading(false);
    }
  }, [user]);
  
  useEffect(() => {
    fetchSnippets();
  }, [fetchSnippets]);
  
  const createSnippet = useCallback(async (input: CreateSnippetInput): Promise<CodeSnippet | null> => {
    if (!user) return null;
    
    try {
      const { data, error } = await supabase
        .from('code_snippets')
        .insert({
          user_id: user.id,
          name: input.name,
          description: input.description,
          code: input.code,
          language: input.language || 'html',
          tags: input.tags || [],
          category: input.category || 'general',
        })
        .select()
        .single();
      
      if (error) throw error;
      
      const snippet: CodeSnippet = {
        id: data.id,
        name: data.name,
        description: data.description || undefined,
        code: data.code,
        language: data.language as 'html' | 'css' | 'javascript',
        tags: data.tags || [],
        category: data.category || 'general',
        isFavorite: false,
        usageCount: 0,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
        isPublic: false,
        sharedWith: [],
      };
      
      setSnippets(prev => [snippet, ...prev]);
      toast.success('Snippet saved!');
      return snippet;
    } catch (err) {
      console.error('Failed to create snippet:', err);
      toast.error('Failed to save snippet');
      return null;
    }
  }, [user]);
  
  const updateSnippet = useCallback(async (id: string, updates: Partial<CreateSnippetInput & { isFavorite?: boolean; isPublic?: boolean }>): Promise<void> => {
    try {
      const dbUpdates: Record<string, unknown> = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.description !== undefined) dbUpdates.description = updates.description;
      if (updates.code !== undefined) dbUpdates.code = updates.code;
      if (updates.language !== undefined) dbUpdates.language = updates.language;
      if (updates.tags !== undefined) dbUpdates.tags = updates.tags;
      if (updates.category !== undefined) dbUpdates.category = updates.category;
      if (updates.isFavorite !== undefined) dbUpdates.is_favorite = updates.isFavorite;
      if (updates.isPublic !== undefined) dbUpdates.is_public = updates.isPublic;
      
      const { error } = await supabase
        .from('code_snippets')
        .update(dbUpdates)
        .eq('id', id);
      
      if (error) throw error;
      
      setSnippets(prev => prev.map(s => 
        s.id === id ? { ...s, ...updates } : s
      ));
      toast.success('Snippet updated');
    } catch (err) {
      console.error('Failed to update snippet:', err);
      toast.error('Failed to update snippet');
    }
  }, []);
  
  const deleteSnippet = useCallback(async (id: string): Promise<void> => {
    try {
      const { error } = await supabase
        .from('code_snippets')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      setSnippets(prev => prev.filter(s => s.id !== id));
      toast.success('Snippet deleted');
    } catch (err) {
      console.error('Failed to delete snippet:', err);
      toast.error('Failed to delete snippet');
    }
  }, []);
  
  const insertSnippet = useCallback(async (id: string): Promise<string> => {
    const snippet = snippets.find(s => s.id === id);
    if (!snippet) return '';
    
    // Update usage count
    await supabase
      .from('code_snippets')
      .update({ 
        usage_count: snippet.usageCount + 1,
        last_used_at: new Date().toISOString(),
      })
      .eq('id', id);
    
    setSnippets(prev => prev.map(s => 
      s.id === id ? { ...s, usageCount: s.usageCount + 1, lastUsedAt: new Date().toISOString() } : s
    ));
    
    return snippet.code;
  }, [snippets]);
  
  const toggleFavorite = useCallback(async (id: string): Promise<void> => {
    const snippet = snippets.find(s => s.id === id);
    if (!snippet) return;
    
    await updateSnippet(id, { isFavorite: !snippet.isFavorite });
  }, [snippets, updateSnippet]);
  
  const searchSnippets = useCallback((query: string, filters?: SnippetFilters): CodeSnippet[] => {
    let filtered = [...snippets];
    
    if (query) {
      const lower = query.toLowerCase();
      filtered = filtered.filter(s => 
        s.name.toLowerCase().includes(lower) ||
        s.description?.toLowerCase().includes(lower) ||
        s.code.toLowerCase().includes(lower) ||
        s.tags.some(t => t.toLowerCase().includes(lower))
      );
    }
    
    if (filters?.language) {
      filtered = filtered.filter(s => s.language === filters.language);
    }
    
    if (filters?.category) {
      filtered = filtered.filter(s => s.category === filters.category);
    }
    
    if (filters?.tags?.length) {
      filtered = filtered.filter(s => 
        filters.tags!.some(t => s.tags.includes(t))
      );
    }
    
    if (filters?.favoritesOnly) {
      filtered = filtered.filter(s => s.isFavorite);
    }
    
    if (filters?.publicOnly) {
      filtered = filtered.filter(s => s.isPublic);
    }
    
    return filtered;
  }, [snippets]);
  
  return {
    snippets,
    loading,
    allTags,
    createSnippet,
    updateSnippet,
    deleteSnippet,
    insertSnippet,
    toggleFavorite,
    searchSnippets,
    refetch: fetchSnippets,
  };
}
