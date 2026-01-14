import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Save, X, Plus, FileCode, Palette, Code } from 'lucide-react';
import type { CodeSnippet } from '@/hooks/useCodeSnippets';

interface CreateSnippetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: {
    name: string;
    description?: string;
    code: string;
    language: 'html' | 'css' | 'javascript';
    tags: string[];
    category: string;
  }) => void;
  initialCode?: string;
  editingSnippet?: CodeSnippet | null;
}

const CATEGORIES = ['components', 'styles', 'scripts', 'utilities', 'general'];

export function CreateSnippetModal({
  open,
  onOpenChange,
  onSave,
  initialCode = '',
  editingSnippet,
}: CreateSnippetModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState<'html' | 'css' | 'javascript'>('html');
  const [category, setCategory] = useState('general');
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  
  // Reset form when opening
  useEffect(() => {
    if (open) {
      if (editingSnippet) {
        setName(editingSnippet.name);
        setDescription(editingSnippet.description || '');
        setCode(editingSnippet.code);
        setLanguage(editingSnippet.language);
        setCategory(editingSnippet.category);
        setTags(editingSnippet.tags);
      } else {
        setName('');
        setDescription('');
        setCode(initialCode);
        setLanguage(detectLanguage(initialCode));
        setCategory('general');
        setTags([]);
      }
    }
  }, [open, initialCode, editingSnippet]);
  
  const detectLanguage = (code: string): 'html' | 'css' | 'javascript' => {
    if (code.includes('<') && code.includes('>')) return 'html';
    if (code.includes('{') && (code.includes(':') || code.includes('@media'))) return 'css';
    if (code.includes('function') || code.includes('const') || code.includes('=>')) return 'javascript';
    return 'html';
  };
  
  const addTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag('');
    }
  };
  
  const removeTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag));
  };
  
  const handleSave = () => {
    if (!name.trim() || !code.trim()) return;
    
    onSave({
      name: name.trim(),
      description: description.trim() || undefined,
      code,
      language,
      tags,
      category,
    });
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>
            {editingSnippet ? 'Edit Snippet' : 'Create Snippet'}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Hero Section"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="language">Language</Label>
              <Select value={language} onValueChange={(v) => setLanguage(v as typeof language)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="html">
                    <div className="flex items-center gap-2">
                      <FileCode className="w-4 h-4" />
                      HTML
                    </div>
                  </SelectItem>
                  <SelectItem value="css">
                    <div className="flex items-center gap-2">
                      <Palette className="w-4 h-4" />
                      CSS
                    </div>
                  </SelectItem>
                  <SelectItem value="javascript">
                    <div className="flex items-center gap-2">
                      <Code className="w-4 h-4" />
                      JavaScript
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of this snippet"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(cat => (
                  <SelectItem key={cat} value={cat} className="capitalize">
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex items-center gap-2">
              <Input
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder="Add tag..."
                className="flex-1"
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
              />
              <Button type="button" variant="outline" size="icon" onClick={addTag}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex items-center gap-1 flex-wrap mt-2">
                {tags.map(tag => (
                  <Badge key={tag} variant="secondary" className="gap-1">
                    {tag}
                    <button onClick={() => removeTag(tag)} className="hover:text-destructive">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="code">Code *</Label>
            <Textarea
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Paste your code here..."
              className="font-mono text-sm min-h-[200px] resize-y"
            />
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!name.trim() || !code.trim()} className="gap-1.5">
            <Save className="w-4 h-4" />
            {editingSnippet ? 'Update' : 'Save'} Snippet
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
