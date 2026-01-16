import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  Search, Filter, Star, Download, ChevronLeft, 
  Tag, Crown, Sparkles, TrendingUp, Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Footer } from '@/components/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface MarketplaceTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  thumbnail_url: string;
  price_cents: number;
  is_free: boolean;
  is_featured: boolean;
  downloads_count: number;
  rating: number;
  reviews_count: number;
  creator_id: string;
}

const categories = [
  'All',
  'Landing Pages',
  'Portfolios',
  'E-commerce',
  'Dashboards',
  'Blogs',
  'SaaS',
  'Agency',
  'Personal',
];

export default function Marketplace() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [templates, setTemplates] = useState<MarketplaceTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<'featured' | 'popular' | 'newest'>('featured');
  
  useEffect(() => {
    fetchTemplates();
  }, []);
  
  const fetchTemplates = async () => {
    try {
      const { data, error } = await supabase
        .from('marketplace_listings')
        .select('*')
        .eq('is_approved', true)
        .order('is_featured', { ascending: false })
        .order('downloads_count', { ascending: false });
      
      if (error) throw error;
      setTemplates(data || []);
    } catch (error) {
      console.error('Error fetching templates:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || 
      template.category.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });
  
  const sortedTemplates = [...filteredTemplates].sort((a, b) => {
    if (sortBy === 'featured') {
      if (a.is_featured !== b.is_featured) return b.is_featured ? 1 : -1;
      return b.downloads_count - a.downloads_count;
    }
    if (sortBy === 'popular') return b.downloads_count - a.downloads_count;
    return 0; // newest would need created_at comparison
  });
  
  const handleUseTemplate = async (template: MarketplaceTemplate) => {
    if (!user) {
      toast.error('Please sign in to use templates');
      return;
    }
    
    if (!template.is_free) {
      toast.info('Premium template - purchase coming soon');
      return;
    }
    
    try {
      // Create a new project from the template
      const { data, error } = await supabase
        .from('projects')
        .insert({
          user_id: user.id,
          title: `${template.name} Project`,
          description: template.description,
          status: 'active',
        })
        .select()
        .single();
      
      if (error) throw error;
      
      // Increment download count
      await supabase
        .from('marketplace_listings')
        .update({ downloads_count: template.downloads_count + 1 })
        .eq('id', template.id);
      
      toast.success(`Template "${template.name}" added to your projects!`);
      
      // Navigate to chat with new project
      window.location.href = `/chat/${data.id}`;
    } catch (error: any) {
      toast.error('Failed to create project from template');
      console.error(error);
    }
  };
  
  // Demo templates for empty state
  const demoTemplates: MarketplaceTemplate[] = [
    {
      id: '1',
      name: 'Modern SaaS Landing',
      description: 'A sleek, conversion-optimized landing page for SaaS products',
      category: 'SaaS',
      tags: ['modern', 'saas', 'landing'],
      thumbnail_url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400',
      price_cents: 0,
      is_free: true,
      is_featured: true,
      downloads_count: 1234,
      rating: 4.8,
      reviews_count: 89,
      creator_id: '',
    },
    {
      id: '2',
      name: 'Creative Portfolio',
      description: 'Showcase your work with this stunning portfolio template',
      category: 'Portfolios',
      tags: ['portfolio', 'creative', 'minimal'],
      thumbnail_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400',
      price_cents: 1999,
      is_free: false,
      is_featured: true,
      downloads_count: 567,
      rating: 4.9,
      reviews_count: 45,
      creator_id: '',
    },
    {
      id: '3',
      name: 'E-commerce Pro',
      description: 'Complete online store with cart and checkout',
      category: 'E-commerce',
      tags: ['shop', 'store', 'ecommerce'],
      thumbnail_url: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=400',
      price_cents: 2999,
      is_free: false,
      is_featured: false,
      downloads_count: 890,
      rating: 4.7,
      reviews_count: 112,
      creator_id: '',
    },
    {
      id: '4',
      name: 'Agency starter',
      description: 'Professional agency website with services showcase',
      category: 'Agency',
      tags: ['agency', 'business', 'professional'],
      thumbnail_url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=400',
      price_cents: 0,
      is_free: true,
      is_featured: false,
      downloads_count: 432,
      rating: 4.6,
      reviews_count: 67,
      creator_id: '',
    },
  ];
  
  const displayTemplates = sortedTemplates.length > 0 ? sortedTemplates : demoTemplates;
  
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <Link to="/dashboard">
              <Button variant="ghost" size="sm">
                <ChevronLeft className="h-4 w-4 mr-1" />
                <span className="hidden sm:inline">Back</span>
              </Button>
            </Link>
            <h1 className="text-lg sm:text-xl font-bold">{t('marketplace.title')}</h1>
          </div>
          
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
            <Button variant="outline" size="sm" className="shrink-0 whitespace-nowrap">
              Submit Template
            </Button>
            {user && (
              <Button variant="outline" size="sm" className="shrink-0 whitespace-nowrap">
                My Purchases
              </Button>
            )}
          </div>
        </div>
      </header>
      
      <main className="container mx-auto px-4 py-8">
        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <Tabs value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
              <TabsList>
                <TabsTrigger value="featured" className="gap-1">
                  <Sparkles className="h-3 w-3" />
                  Featured
                </TabsTrigger>
                <TabsTrigger value="popular" className="gap-1">
                  <TrendingUp className="h-3 w-3" />
                  Popular
                </TabsTrigger>
                <TabsTrigger value="newest" className="gap-1">
                  <Clock className="h-3 w-3" />
                  Newest
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>
        
        {/* Categories */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          {categories.map((category) => (
            <Button
              key={category}
              variant={selectedCategory === category ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(category)}
              className="whitespace-nowrap"
            >
              {category}
            </Button>
          ))}
        </div>
        
        {/* Templates Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Card key={i} className="animate-pulse">
                <div className="aspect-video bg-muted" />
                <CardContent className="p-4 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {displayTemplates.map((template, index) => (
              <motion.div
                key={template.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="group overflow-hidden hover:shadow-lg transition-all duration-300 border-border">
                  <div className="relative aspect-video overflow-hidden">
                    <img
                      src={template.thumbnail_url || 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400'}
                      alt={template.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    
                    {/* Badges */}
                    <div className="absolute top-2 left-2 flex gap-1">
                      {template.is_featured && (
                        <Badge className="bg-primary text-primary-foreground">
                          <Sparkles className="h-3 w-3 mr-1" />
                          Featured
                        </Badge>
                      )}
                      {!template.is_free && (
                        <Badge variant="secondary" className="bg-amber-500/90 text-white">
                          <Crown className="h-3 w-3 mr-1" />
                          Premium
                        </Badge>
                      )}
                    </div>
                    
                    {/* Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4">
                      <div className="flex gap-2">
                        <Button size="sm" variant="secondary">
                          Preview
                        </Button>
                        <Button size="sm" onClick={() => handleUseTemplate(template)}>
                          {template.is_free ? 'Use Free' : `$${(template.price_cents / 100).toFixed(2)}`}
                        </Button>
                      </div>
                    </div>
                  </div>
                  
                  <CardContent className="p-4">
                    <h3 className="font-semibold truncate">{template.name}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                      {template.description}
                    </p>
                    
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-1 text-sm">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                        <span>{template.rating}</span>
                        <span className="text-muted-foreground">({template.reviews_count})</span>
                      </div>
                      
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Download className="h-4 w-4" />
                        <span>{template.downloads_count.toLocaleString()}</span>
                      </div>
                    </div>
                    
                    <div className="flex gap-1 mt-3 flex-wrap">
                      {template.tags?.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
        
        {/* Creator CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-16 text-center bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 rounded-2xl p-8 md:p-12"
        >
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            Become a Template Creator
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto mb-6">
            Share your designs with thousands of users and earn 70% of every sale. 
            Join our creator community today.
          </p>
          <Button size="lg" className="gap-2">
            <Crown className="h-4 w-4" />
            Start Earning
          </Button>
        </motion.div>
      </main>
      
      <Footer />
    </div>
  );
}
