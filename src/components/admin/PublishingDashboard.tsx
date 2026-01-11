import { useState, useEffect } from 'react';
import { 
  Globe, Download, Star, TrendingUp, Eye, ShoppingCart,
  MoreVertical, ExternalLink, RefreshCw, BarChart3, Trash2,
  CheckCircle, XCircle, Clock, DollarSign
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface MarketplaceItem {
  id: string;
  template_id: string;
  price_cents: number;
  downloads: number;
  rating: number | null;
  review_count: number;
  is_active: boolean;
  published_at: string;
  template?: {
    id: string;
    name: string;
    category: string;
    description: string | null;
    preview_image: string | null;
    is_featured: boolean;
  };
}

interface Stats {
  totalPublished: number;
  totalDownloads: number;
  averageRating: number;
  revenue: number;
}

export function PublishingDashboard() {
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats>({
    totalPublished: 0,
    totalDownloads: 0,
    averageRating: 0,
    revenue: 0,
  });
  const [selectedItem, setSelectedItem] = useState<MarketplaceItem | null>(null);
  const [editingPrice, setEditingPrice] = useState<number>(0);

  useEffect(() => {
    fetchMarketplaceItems();
  }, []);

  const fetchMarketplaceItems = async () => {
    try {
      const { data, error } = await supabase
        .from('marketplace_templates')
        .select(`
          *,
          template:admin_templates(id, name, category, description, preview_image, is_featured)
        `)
        .order('published_at', { ascending: false });

      if (error) throw error;
      
      const itemsData = (data || []) as MarketplaceItem[];
      setItems(itemsData);

      // Calculate stats
      const totalDownloads = itemsData.reduce((acc, item) => acc + item.downloads, 0);
      const ratedItems = itemsData.filter(item => item.rating !== null);
      const avgRating = ratedItems.length > 0 
        ? ratedItems.reduce((acc, item) => acc + (item.rating || 0), 0) / ratedItems.length 
        : 0;
      const revenue = itemsData.reduce((acc, item) => acc + (item.price_cents * item.downloads), 0);

      setStats({
        totalPublished: itemsData.length,
        totalDownloads,
        averageRating: avgRating,
        revenue: revenue / 100, // Convert cents to dollars
      });
    } catch (err) {
      console.error('Failed to fetch marketplace items:', err);
      toast.error('Failed to load published content');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (item: MarketplaceItem) => {
    try {
      const { error } = await supabase
        .from('marketplace_templates')
        .update({ is_active: !item.is_active })
        .eq('id', item.id);

      if (error) throw error;
      toast.success(item.is_active ? 'Unpublished' : 'Published');
      fetchMarketplaceItems();
    } catch (err) {
      console.error('Failed to toggle:', err);
      toast.error('Failed to update');
    }
  };

  const handleUpdatePrice = async () => {
    if (!selectedItem) return;

    try {
      const { error } = await supabase
        .from('marketplace_templates')
        .update({ price_cents: editingPrice })
        .eq('id', selectedItem.id);

      if (error) throw error;
      toast.success('Price updated');
      setSelectedItem(null);
      fetchMarketplaceItems();
    } catch (err) {
      console.error('Failed to update price:', err);
      toast.error('Failed to update price');
    }
  };

  const handleRemoveFromMarketplace = async (item: MarketplaceItem) => {
    if (!confirm('Remove from marketplace?')) return;

    try {
      const { error } = await supabase
        .from('marketplace_templates')
        .delete()
        .eq('id', item.id);

      if (error) throw error;
      toast.success('Removed from marketplace');
      fetchMarketplaceItems();
    } catch (err) {
      console.error('Failed to remove:', err);
      toast.error('Failed to remove');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Globe className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-semibold">Publishing Dashboard</h2>
          <p className="text-sm text-muted-foreground">Manage your marketplace content</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-primary/10">
              <Globe className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Published</p>
              <p className="text-2xl font-bold">{stats.totalPublished}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-green-500/10">
              <Download className="h-5 w-5 text-green-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Downloads</p>
              <p className="text-2xl font-bold">{stats.totalDownloads}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-amber-500/10">
              <Star className="h-5 w-5 text-amber-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Avg Rating</p>
              <p className="text-2xl font-bold">
                {stats.averageRating > 0 ? stats.averageRating.toFixed(1) : 'N/A'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-purple-500/10">
              <DollarSign className="h-5 w-5 text-purple-500" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Revenue</p>
              <p className="text-2xl font-bold">${stats.revenue.toFixed(2)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Content Tabs */}
      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All Published</TabsTrigger>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="inactive">Inactive</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <ItemsList 
            items={items}
            onToggle={handleToggleActive}
            onEdit={setSelectedItem}
            onRemove={handleRemoveFromMarketplace}
          />
        </TabsContent>

        <TabsContent value="active">
          <ItemsList 
            items={items.filter(i => i.is_active)}
            onToggle={handleToggleActive}
            onEdit={setSelectedItem}
            onRemove={handleRemoveFromMarketplace}
          />
        </TabsContent>

        <TabsContent value="inactive">
          <ItemsList 
            items={items.filter(i => !i.is_active)}
            onToggle={handleToggleActive}
            onEdit={setSelectedItem}
            onRemove={handleRemoveFromMarketplace}
          />
        </TabsContent>
      </Tabs>

      {/* Edit Price Dialog */}
      <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Marketplace Listing</DialogTitle>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-4">
              <div>
                <h3 className="font-medium">{selectedItem.template?.name}</h3>
                <p className="text-sm text-muted-foreground">{selectedItem.template?.description}</p>
              </div>

              <div className="space-y-2">
                <Label>Price (cents, 0 = free)</Label>
                <Input 
                  type="number"
                  value={editingPrice}
                  onChange={(e) => setEditingPrice(Number(e.target.value))}
                  min={0}
                  step={100}
                />
                <p className="text-xs text-muted-foreground">
                  Display price: ${(editingPrice / 100).toFixed(2)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Switch 
                  checked={selectedItem.is_active}
                  onCheckedChange={() => handleToggleActive(selectedItem)}
                />
                <Label>Active in marketplace</Label>
              </div>

              <div className="flex gap-2">
                <Button onClick={handleUpdatePrice} className="flex-1">
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Items List Component
function ItemsList({ 
  items, 
  onToggle, 
  onEdit, 
  onRemove 
}: { 
  items: MarketplaceItem[];
  onToggle: (item: MarketplaceItem) => void;
  onEdit: (item: MarketplaceItem) => void;
  onRemove: (item: MarketplaceItem) => void;
}) {
  if (items.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Globe className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>No published content</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <Card key={item.id}>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              {/* Preview */}
              <div className="w-16 h-16 rounded bg-muted flex items-center justify-center overflow-hidden">
                {item.template?.preview_image ? (
                  <img 
                    src={item.template.preview_image} 
                    alt={item.template?.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Globe className="h-6 w-6 text-muted-foreground" />
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium truncate">{item.template?.name}</h3>
                  {item.template?.is_featured && (
                    <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/50">
                      <Star className="h-3 w-3 mr-1" />
                      Featured
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                  <span className="flex items-center gap-1">
                    <Download className="h-3 w-3" />
                    {item.downloads}
                  </span>
                  {item.rating && (
                    <span className="flex items-center gap-1">
                      <Star className="h-3 w-3" />
                      {item.rating.toFixed(1)}
                    </span>
                  )}
                  <span>
                    {item.price_cents === 0 ? 'Free' : `$${(item.price_cents / 100).toFixed(2)}`}
                  </span>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center gap-2">
                {item.is_active ? (
                  <Badge variant="default" className="bg-green-500/10 text-green-500 border-green-500/50">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Active
                  </Badge>
                ) : (
                  <Badge variant="secondary">
                    <XCircle className="h-3 w-3 mr-1" />
                    Inactive
                  </Badge>
                )}
              </div>

              {/* Actions */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onEdit(item)}>
                    <DollarSign className="h-4 w-4 mr-2" />
                    Edit Price
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onToggle(item)}>
                    {item.is_active ? (
                      <>
                        <XCircle className="h-4 w-4 mr-2" />
                        Deactivate
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Activate
                      </>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => onRemove(item)}
                    className="text-destructive"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Remove
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
