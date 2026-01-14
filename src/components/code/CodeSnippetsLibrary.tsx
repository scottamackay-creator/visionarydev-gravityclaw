import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BookMarked,
  Plus,
  Search,
  Star,
  StarOff,
  Code,
  FileCode,
  Palette,
  Globe,
  Clock,
  TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCodeSnippets, type CodeSnippet, type SnippetFilters } from '@/hooks/useCodeSnippets';
import { SnippetCard } from './SnippetCard';
import { CreateSnippetModal } from './CreateSnippetModal';

interface CodeSnippetsLibraryProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (code: string) => void;
  initialCode?: string;
}

const LANGUAGE_ICONS = {
  html: FileCode,
  css: Palette,
  javascript: Code,
};

export function CodeSnippetsLibrary({
  open,
  onOpenChange,
  onInsert,
  initialCode,
}: CodeSnippetsLibraryProps) {
  const {
    snippets,
    loading,
    allTags,
    createSnippet,
    updateSnippet,
    deleteSnippet,
    insertSnippet,
    toggleFavorite,
    searchSnippets,
  } = useCodeSnippets();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'favorites' | 'recent' | 'public'>('all');
  const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingSnippet, setEditingSnippet] = useState<CodeSnippet | null>(null);
  
  const filteredSnippets = useMemo(() => {
    const filters: SnippetFilters = {
      language: selectedLanguage || undefined,
      tags: selectedTags.length > 0 ? selectedTags : undefined,
      favoritesOnly: activeTab === 'favorites',
      publicOnly: activeTab === 'public',
    };
    
    let results = searchSnippets(searchQuery, filters);
    
    // Sort by recent for 'recent' tab
    if (activeTab === 'recent') {
      results = results
        .filter(s => s.lastUsedAt)
        .sort((a, b) => 
          new Date(b.lastUsedAt || 0).getTime() - new Date(a.lastUsedAt || 0).getTime()
        )
        .slice(0, 10);
    }
    
    // Sort by usage for 'all' tab
    if (activeTab === 'all' && !searchQuery) {
      results = [...results].sort((a, b) => b.usageCount - a.usageCount);
    }
    
    return results;
  }, [snippets, searchQuery, selectedLanguage, selectedTags, activeTab, searchSnippets]);
  
  const handleInsert = async (id: string) => {
    const code = await insertSnippet(id);
    if (code) {
      onInsert(code);
      onOpenChange(false);
    }
  };
  
  const handleEdit = (snippet: CodeSnippet) => {
    setEditingSnippet(snippet);
    setCreateModalOpen(true);
  };
  
  const handleSave = async (data: { name: string; description?: string; code: string; language: 'html' | 'css' | 'javascript'; tags: string[]; category: string }) => {
    if (editingSnippet) {
      await updateSnippet(editingSnippet.id, data);
    } else {
      await createSnippet(data);
    }
    setEditingSnippet(null);
    setCreateModalOpen(false);
  };
  
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col p-0">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle className="flex items-center gap-2">
              <BookMarked className="w-5 h-5" />
              Code Snippets
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 flex flex-col min-h-0 p-4 pt-2">
            {/* Search and Actions */}
            <div className="flex items-center gap-2 mb-3">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search snippets..."
                  className="pl-9"
                />
              </div>
              <Button onClick={() => { setEditingSnippet(null); setCreateModalOpen(true); }} className="gap-1.5">
                <Plus className="w-4 h-4" />
                New
              </Button>
            </div>
            
            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="flex-1 flex flex-col min-h-0">
              <TabsList className="shrink-0 w-full justify-start">
                <TabsTrigger value="all" className="gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5" />
                  All
                </TabsTrigger>
                <TabsTrigger value="favorites" className="gap-1.5">
                  <Star className="w-3.5 h-3.5" />
                  Favorites
                </TabsTrigger>
                <TabsTrigger value="recent" className="gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Recent
                </TabsTrigger>
                <TabsTrigger value="public" className="gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  Public
                </TabsTrigger>
              </TabsList>
              
              {/* Filters */}
              <div className="flex items-center gap-2 py-2 flex-wrap">
                <span className="text-xs text-muted-foreground">Filter:</span>
                {(['html', 'css', 'javascript'] as const).map(lang => {
                  const Icon = LANGUAGE_ICONS[lang];
                  return (
                    <Button
                      key={lang}
                      variant={selectedLanguage === lang ? 'secondary' : 'outline'}
                      size="sm"
                      className="h-6 text-xs gap-1 px-2"
                      onClick={() => setSelectedLanguage(selectedLanguage === lang ? null : lang)}
                    >
                      <Icon className="w-3 h-3" />
                      {lang.toUpperCase()}
                    </Button>
                  );
                })}
                {allTags.slice(0, 5).map(tag => (
                  <Badge
                    key={tag}
                    variant={selectedTags.includes(tag) ? 'default' : 'outline'}
                    className="cursor-pointer text-xs"
                    onClick={() => setSelectedTags(prev => 
                      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
                    )}
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
              
              <TabsContent value={activeTab} className="flex-1 mt-0 min-h-0">
                <ScrollArea className="h-full">
                  {loading ? (
                    <div className="text-center py-12 text-muted-foreground">
                      Loading snippets...
                    </div>
                  ) : filteredSnippets.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <BookMarked className="w-12 h-12 mx-auto mb-3 opacity-20" />
                      <p className="font-medium">No snippets found</p>
                      <p className="text-sm">Create your first snippet or adjust filters</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pr-4">
                      {filteredSnippets.map(snippet => (
                        <SnippetCard
                          key={snippet.id}
                          snippet={snippet}
                          onInsert={() => handleInsert(snippet.id)}
                          onEdit={() => handleEdit(snippet)}
                          onDelete={() => deleteSnippet(snippet.id)}
                          onToggleFavorite={() => toggleFavorite(snippet.id)}
                        />
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </div>
        </DialogContent>
      </Dialog>
      
      <CreateSnippetModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        onSave={handleSave}
        initialCode={editingSnippet?.code || initialCode}
        editingSnippet={editingSnippet}
      />
    </>
  );
}
