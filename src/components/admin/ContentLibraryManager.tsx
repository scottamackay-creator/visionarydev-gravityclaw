import { useState, useEffect } from 'react';
import { 
  Library, Plus, Edit2, Trash2, Eye, Upload, Globe, Star, 
  Tag, Search, Filter, MoreVertical, Copy, Download, ShoppingCart
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface AdminTemplate {
  id: string;
  name: string;
  category: string;
  description: string | null;
  html_template: string;
  css_template: string | null;
  js_template: string | null;
  preview_image: string | null;
  tags: string[] | null;
  is_public: boolean;
  is_featured: boolean;
  usage_count: number;
  created_at: string;
}

interface MarketplaceTemplate {
  id: string;
  template_id: string;
  price_cents: number;
  downloads: number;
  rating: number | null;
  is_active: boolean;
}

const CATEGORIES = [
  'hero', 'navigation', 'footer', 'pricing', 'features', 
  'testimonials', 'contact', 'cta', 'about', 'gallery', 
  'blog', 'dashboard', 'auth', 'landing', 'other'
];

export function ContentLibraryManager() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<AdminTemplate[]>([]);
  const [marketplaceItems, setMarketplaceItems] = useState<MarketplaceTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [editingTemplate, setEditingTemplate] = useState<AdminTemplate | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<AdminTemplate | null>(null);
  
  // Form state for create/edit
  const [formData, setFormData] = useState({
    name: '',
    category: 'other',
    description: '',
    html_template: '',
    css_template: '',
    js_template: '',
    tags: '',
    is_public: false,
    is_featured: false,
  });

  useEffect(() => {
    fetchTemplates();
    fetchMarketplaceItems();
  }, []);

  const fetchTemplates = async () => {
    try {
      const { data, error } = await supabase
        .from('admin_templates')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTemplates(data || []);
    } catch (err) {
      console.error('Failed to fetch templates:', err);
      toast.error('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const fetchMarketplaceItems = async () => {
    try {
      const { data, error } = await supabase
        .from('marketplace_templates')
        .select('*');

      if (error) throw error;
      setMarketplaceItems(data || []);
    } catch (err) {
      console.error('Failed to fetch marketplace items:', err);
    }
  };

  const handleCreateTemplate = async () => {
    if (!user) return;
    
    try {
      const { error } = await supabase
        .from('admin_templates')
        .insert({
          admin_id: user.id,
          name: formData.name,
          category: formData.category,
          description: formData.description || null,
          html_template: formData.html_template,
          css_template: formData.css_template || null,
          js_template: formData.js_template || null,
          tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : null,
          is_public: formData.is_public,
          is_featured: formData.is_featured,
        });

      if (error) throw error;
      
      toast.success('Template created successfully!');
      setIsCreateDialogOpen(false);
      resetForm();
      fetchTemplates();
    } catch (err) {
      console.error('Failed to create template:', err);
      toast.error('Failed to create template');
    }
  };

  const handleUpdateTemplate = async () => {
    if (!editingTemplate) return;
    
    try {
      const { error } = await supabase
        .from('admin_templates')
        .update({
          name: formData.name,
          category: formData.category,
          description: formData.description || null,
          html_template: formData.html_template,
          css_template: formData.css_template || null,
          js_template: formData.js_template || null,
          tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : null,
          is_public: formData.is_public,
          is_featured: formData.is_featured,
        })
        .eq('id', editingTemplate.id);

      if (error) throw error;
      
      toast.success('Template updated successfully!');
      setEditingTemplate(null);
      resetForm();
      fetchTemplates();
    } catch (err) {
      console.error('Failed to update template:', err);
      toast.error('Failed to update template');
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return;
    
    try {
      const { error } = await supabase
        .from('admin_templates')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast.success('Template deleted');
      fetchTemplates();
    } catch (err) {
      console.error('Failed to delete template:', err);
      toast.error('Failed to delete template');
    }
  };

  const handlePublishToMarketplace = async (template: AdminTemplate) => {
    try {
      // Check if already published
      const existing = marketplaceItems.find(m => m.template_id === template.id);
      if (existing) {
        toast.info('Template already in marketplace');
        return;
      }

      const { error } = await supabase
        .from('marketplace_templates')
        .insert({
          template_id: template.id,
          price_cents: 0, // Free by default
          is_active: true,
        });

      if (error) throw error;
      
      // Also make template public
      await supabase
        .from('admin_templates')
        .update({ is_public: true })
        .eq('id', template.id);
      
      toast.success('Published to marketplace!');
      fetchMarketplaceItems();
      fetchTemplates();
    } catch (err) {
      console.error('Failed to publish:', err);
      toast.error('Failed to publish to marketplace');
    }
  };

  const handleDuplicateTemplate = async (template: AdminTemplate) => {
    if (!user) return;
    
    try {
      const { error } = await supabase
        .from('admin_templates')
        .insert({
          admin_id: user.id,
          name: `${template.name} (Copy)`,
          category: template.category,
          description: template.description,
          html_template: template.html_template,
          css_template: template.css_template,
          js_template: template.js_template,
          tags: template.tags,
          is_public: false,
          is_featured: false,
        });

      if (error) throw error;
      
      toast.success('Template duplicated');
      fetchTemplates();
    } catch (err) {
      console.error('Failed to duplicate:', err);
      toast.error('Failed to duplicate template');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: 'other',
      description: '',
      html_template: '',
      css_template: '',
      js_template: '',
      tags: '',
      is_public: false,
      is_featured: false,
    });
  };

  const openEditDialog = (template: AdminTemplate) => {
    setFormData({
      name: template.name,
      category: template.category,
      description: template.description || '',
      html_template: template.html_template,
      css_template: template.css_template || '',
      js_template: template.js_template || '',
      tags: template.tags?.join(', ') || '',
      is_public: template.is_public,
      is_featured: template.is_featured,
    });
    setEditingTemplate(template);
  };

  const filteredTemplates = templates.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const isInMarketplace = (templateId: string) => {
    return marketplaceItems.some(m => m.template_id === templateId);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Library className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Content Library</h2>
            <p className="text-sm text-muted-foreground">
              {templates.length} templates · {marketplaceItems.length} published
            </p>
          </div>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { resetForm(); setIsCreateDialogOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" />
              New Template
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Template</DialogTitle>
            </DialogHeader>
            <TemplateForm 
              formData={formData}
              setFormData={setFormData}
              onSubmit={handleCreateTemplate}
              submitLabel="Create Template"
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[180px]">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {CATEGORIES.map(cat => (
              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Templates Grid */}
      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All Templates</TabsTrigger>
          <TabsTrigger value="published">Published</TabsTrigger>
          <TabsTrigger value="featured">Featured</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <TemplateGrid 
            templates={filteredTemplates}
            isInMarketplace={isInMarketplace}
            onEdit={openEditDialog}
            onDelete={handleDeleteTemplate}
            onDuplicate={handleDuplicateTemplate}
            onPublish={handlePublishToMarketplace}
            onPreview={setPreviewTemplate}
          />
        </TabsContent>

        <TabsContent value="published">
          <TemplateGrid 
            templates={filteredTemplates.filter(t => isInMarketplace(t.id))}
            isInMarketplace={isInMarketplace}
            onEdit={openEditDialog}
            onDelete={handleDeleteTemplate}
            onDuplicate={handleDuplicateTemplate}
            onPublish={handlePublishToMarketplace}
            onPreview={setPreviewTemplate}
          />
        </TabsContent>

        <TabsContent value="featured">
          <TemplateGrid 
            templates={filteredTemplates.filter(t => t.is_featured)}
            isInMarketplace={isInMarketplace}
            onEdit={openEditDialog}
            onDelete={handleDeleteTemplate}
            onDuplicate={handleDuplicateTemplate}
            onPublish={handlePublishToMarketplace}
            onPreview={setPreviewTemplate}
          />
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={!!editingTemplate} onOpenChange={(open) => !open && setEditingTemplate(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Template</DialogTitle>
          </DialogHeader>
          <TemplateForm 
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleUpdateTemplate}
            submitLabel="Update Template"
          />
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={!!previewTemplate} onOpenChange={(open) => !open && setPreviewTemplate(null)}>
        <DialogContent className="max-w-6xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{previewTemplate?.name}</DialogTitle>
          </DialogHeader>
          <div className="border rounded-lg overflow-hidden bg-white" style={{ height: '70vh' }}>
            {previewTemplate && (
              <iframe
                srcDoc={`
                  <!DOCTYPE html>
                  <html>
                    <head>
                      <style>${previewTemplate.css_template || ''}</style>
                    </head>
                    <body>
                      ${previewTemplate.html_template}
                      <script>${previewTemplate.js_template || ''}</script>
                    </body>
                  </html>
                `}
                className="w-full h-full border-0"
                sandbox="allow-scripts"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Template Form Component
function TemplateForm({ 
  formData, 
  setFormData, 
  onSubmit, 
  submitLabel 
}: { 
  formData: any; 
  setFormData: (data: any) => void;
  onSubmit: () => void;
  submitLabel: string;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Name</Label>
          <Input 
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Template name"
          />
        </div>
        <div className="space-y-2">
          <Label>Category</Label>
          <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map(cat => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea 
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Brief description..."
          rows={2}
        />
      </div>

      <div className="space-y-2">
        <Label>HTML Template</Label>
        <Textarea 
          value={formData.html_template}
          onChange={(e) => setFormData({ ...formData, html_template: e.target.value })}
          placeholder="<div>...</div>"
          rows={8}
          className="font-mono text-sm"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>CSS (optional)</Label>
          <Textarea 
            value={formData.css_template}
            onChange={(e) => setFormData({ ...formData, css_template: e.target.value })}
            placeholder=".class { ... }"
            rows={5}
            className="font-mono text-sm"
          />
        </div>
        <div className="space-y-2">
          <Label>JavaScript (optional)</Label>
          <Textarea 
            value={formData.js_template}
            onChange={(e) => setFormData({ ...formData, js_template: e.target.value })}
            placeholder="// code..."
            rows={5}
            className="font-mono text-sm"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Tags (comma-separated)</Label>
        <Input 
          value={formData.tags}
          onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
          placeholder="modern, dark, glassmorphism"
        />
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <Switch 
            checked={formData.is_public}
            onCheckedChange={(checked) => setFormData({ ...formData, is_public: checked })}
          />
          <Label>Public</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch 
            checked={formData.is_featured}
            onCheckedChange={(checked) => setFormData({ ...formData, is_featured: checked })}
          />
          <Label>Featured</Label>
        </div>
      </div>

      <Button onClick={onSubmit} className="w-full">
        {submitLabel}
      </Button>
    </div>
  );
}

// Template Grid Component
function TemplateGrid({ 
  templates, 
  isInMarketplace,
  onEdit, 
  onDelete, 
  onDuplicate,
  onPublish,
  onPreview 
}: { 
  templates: AdminTemplate[];
  isInMarketplace: (id: string) => boolean;
  onEdit: (t: AdminTemplate) => void;
  onDelete: (id: string) => void;
  onDuplicate: (t: AdminTemplate) => void;
  onPublish: (t: AdminTemplate) => void;
  onPreview: (t: AdminTemplate) => void;
}) {
  if (templates.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Library className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>No templates found</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {templates.map((template) => (
        <Card key={template.id} className="group relative overflow-hidden">
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-base">{template.name}</CardTitle>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary" className="text-xs">
                    {template.category}
                  </Badge>
                  {template.is_featured && (
                    <Badge variant="default" className="text-xs">
                      <Star className="h-3 w-3 mr-1" />
                      Featured
                    </Badge>
                  )}
                  {isInMarketplace(template.id) && (
                    <Badge variant="outline" className="text-xs text-green-500 border-green-500">
                      <Globe className="h-3 w-3 mr-1" />
                      Published
                    </Badge>
                  )}
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onPreview(template)}>
                    <Eye className="h-4 w-4 mr-2" />
                    Preview
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onEdit(template)}>
                    <Edit2 className="h-4 w-4 mr-2" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDuplicate(template)}>
                    <Copy className="h-4 w-4 mr-2" />
                    Duplicate
                  </DropdownMenuItem>
                  {!isInMarketplace(template.id) && (
                    <DropdownMenuItem onClick={() => onPublish(template)}>
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      Publish to Marketplace
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem 
                    onClick={() => onDelete(template.id)}
                    className="text-destructive"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground line-clamp-2">
              {template.description || 'No description'}
            </p>
            {template.tags && template.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {template.tags.slice(0, 3).map((tag, i) => (
                  <Badge key={i} variant="outline" className="text-xs">
                    <Tag className="h-3 w-3 mr-1" />
                    {tag}
                  </Badge>
                ))}
                {template.tags.length > 3 && (
                  <Badge variant="outline" className="text-xs">
                    +{template.tags.length - 3}
                  </Badge>
                )}
              </div>
            )}
            <div className="flex items-center justify-between mt-3 pt-3 border-t text-xs text-muted-foreground">
              <span>{template.usage_count} uses</span>
              <span>{new Date(template.created_at).toLocaleDateString()}</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
