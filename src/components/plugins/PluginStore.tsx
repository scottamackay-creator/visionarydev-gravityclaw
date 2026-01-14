import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Search, 
  Star, 
  Download, 
  Check, 
  ExternalLink,
  Zap,
  Shield,
  BarChart3,
  Palette,
  Code2,
  Plug,
  TrendingUp,
  Users
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";

interface Plugin {
  id: string;
  name: string;
  description: string;
  author: string;
  version: string;
  category: string;
  rating: number;
  downloads: number;
  price: number;
  icon: string;
  installed: boolean;
  featured?: boolean;
  tags: string[];
}

// Category icons used in CATEGORIES array below
const getCategoryIcon = (category: string): React.ReactNode => {
  const icons: Record<string, React.ReactNode> = {
    'integrations': <Plug className="h-4 w-4" />,
    'ui-components': <Palette className="h-4 w-4" />,
    'ai-extensions': <Zap className="h-4 w-4" />,
    'analytics': <BarChart3 className="h-4 w-4" />,
    'security': <Shield className="h-4 w-4" />,
    'developer-tools': <Code2 className="h-4 w-4" />
  };
  return icons[category] || <Plug className="h-4 w-4" />;
};

const MOCK_PLUGINS: Plugin[] = [
  {
    id: '1',
    name: 'Stripe Payments Pro',
    description: 'Advanced Stripe integration with subscriptions, invoicing, and analytics dashboard.',
    author: 'VisionaryDev',
    version: '2.1.0',
    category: 'integrations',
    rating: 4.9,
    downloads: 12500,
    price: 0,
    icon: '💳',
    installed: false,
    featured: true,
    tags: ['payments', 'stripe', 'subscriptions']
  },
  {
    id: '2',
    name: 'Advanced Charts',
    description: 'Beautiful, interactive charts powered by D3.js and Recharts with 50+ chart types.',
    author: 'DataViz Pro',
    version: '3.0.0',
    category: 'ui-components',
    rating: 4.8,
    downloads: 8900,
    price: 29,
    icon: '📊',
    installed: true,
    tags: ['charts', 'visualization', 'analytics']
  },
  {
    id: '3',
    name: 'AI Code Reviewer',
    description: 'Automatic code review with security analysis, best practices, and optimization tips.',
    author: 'CodeGuard',
    version: '1.5.0',
    category: 'ai-extensions',
    rating: 4.7,
    downloads: 5600,
    price: 49,
    icon: '🤖',
    installed: false,
    featured: true,
    tags: ['ai', 'code-review', 'security']
  },
  {
    id: '4',
    name: 'Google Analytics 4',
    description: 'Full GA4 integration with event tracking, user flows, and conversion funnels.',
    author: 'Analytics Hub',
    version: '2.0.0',
    category: 'analytics',
    rating: 4.6,
    downloads: 15000,
    price: 0,
    icon: '📈',
    installed: false,
    tags: ['analytics', 'google', 'tracking']
  },
  {
    id: '5',
    name: 'Auth Guard Pro',
    description: 'Advanced authentication with 2FA, passkeys, and SSO integration.',
    author: 'SecureAuth',
    version: '1.8.0',
    category: 'security',
    rating: 4.9,
    downloads: 7800,
    price: 39,
    icon: '🔐',
    installed: false,
    tags: ['auth', 'security', '2fa']
  },
  {
    id: '6',
    name: 'Form Builder Pro',
    description: 'Drag-and-drop form builder with validation, conditional logic, and integrations.',
    author: 'FormMaster',
    version: '4.2.0',
    category: 'ui-components',
    rating: 4.5,
    downloads: 9200,
    price: 19,
    icon: '📝',
    installed: false,
    tags: ['forms', 'validation', 'builder']
  },
  {
    id: '7',
    name: 'Map Integration',
    description: 'Google Maps and Mapbox integration with custom markers and routing.',
    author: 'GeoTools',
    version: '2.3.0',
    category: 'ui-components',
    rating: 4.4,
    downloads: 4500,
    price: 0,
    icon: '🗺️',
    installed: false,
    tags: ['maps', 'geolocation', 'routing']
  },
  {
    id: '8',
    name: 'AI Image Generator',
    description: 'Generate images with DALL-E and Stable Diffusion directly in your projects.',
    author: 'CreativeAI',
    version: '1.2.0',
    category: 'ai-extensions',
    rating: 4.8,
    downloads: 6700,
    price: 59,
    icon: '🎨',
    installed: false,
    featured: true,
    tags: ['ai', 'images', 'generation']
  }
];

const CATEGORIES = [
  { id: 'all', label: 'All Plugins', icon: <Plug className="h-4 w-4" /> },
  { id: 'integrations', label: 'Integrations', icon: <ExternalLink className="h-4 w-4" /> },
  { id: 'ui-components', label: 'UI Components', icon: <Palette className="h-4 w-4" /> },
  { id: 'ai-extensions', label: 'AI Extensions', icon: <Zap className="h-4 w-4" /> },
  { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { id: 'security', label: 'Security', icon: <Shield className="h-4 w-4" /> },
  { id: 'developer-tools', label: 'Developer Tools', icon: <Code2 className="h-4 w-4" /> }
];

export function PluginStore() {
  const [plugins, setPlugins] = useState<Plugin[]>(MOCK_PLUGINS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [installing, setInstalling] = useState<string | null>(null);

  const filteredPlugins = plugins.filter(plugin => {
    const matchesSearch = plugin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         plugin.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         plugin.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === 'all' || plugin.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const featuredPlugins = plugins.filter(p => p.featured);

  const handleInstall = async (pluginId: string) => {
    setInstalling(pluginId);
    
    // Simulate installation
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setPlugins(prev => prev.map(p => 
      p.id === pluginId ? { ...p, installed: true } : p
    ));
    
    setInstalling(null);
    toast.success('Plugin installed successfully!');
  };

  const handleUninstall = async (pluginId: string) => {
    setPlugins(prev => prev.map(p => 
      p.id === pluginId ? { ...p, installed: false } : p
    ));
    toast.success('Plugin uninstalled');
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map(star => (
          <Star
            key={star}
            className={`h-3 w-3 ${star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/30'}`}
          />
        ))}
        <span className="ml-1 text-xs text-muted-foreground">{rating.toFixed(1)}</span>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Plug className="h-5 w-5 text-primary" />
              Plugin Store
            </h2>
            <p className="text-sm text-muted-foreground">
              Extend your app with powerful integrations
            </p>
          </div>
          <Badge variant="secondary" className="gap-1">
            <TrendingUp className="h-3 w-3" />
            {plugins.length} plugins
          </Badge>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search plugins..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Featured Section */}
          {selectedCategory === 'all' && !searchQuery && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Star className="h-4 w-4 text-yellow-500" />
                Featured Plugins
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {featuredPlugins.map(plugin => (
                  <motion.div
                    key={plugin.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20 hover:border-primary/40 transition-colors">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">{plugin.icon}</span>
                            <div>
                              <CardTitle className="text-sm">{plugin.name}</CardTitle>
                              <CardDescription className="text-xs">by {plugin.author}</CardDescription>
                            </div>
                          </div>
                          <Badge variant="secondary" className="text-xs">
                            {plugin.price === 0 ? 'Free' : `$${plugin.price}`}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {plugin.description}
                        </p>
                        <div className="flex items-center justify-between">
                          {renderStars(plugin.rating)}
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Download className="h-3 w-3" />
                            {(plugin.downloads / 1000).toFixed(1)}k
                          </div>
                        </div>
                        <Button
                          size="sm"
                          className="w-full"
                          variant={plugin.installed ? "outline" : "default"}
                          onClick={() => plugin.installed ? handleUninstall(plugin.id) : handleInstall(plugin.id)}
                          disabled={installing === plugin.id}
                        >
                          {installing === plugin.id ? (
                            <>
                              <motion.div
                                className="h-4 w-4 border-2 border-current border-t-transparent rounded-full mr-2"
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                              />
                              Installing...
                            </>
                          ) : plugin.installed ? (
                            <>
                              <Check className="h-4 w-4 mr-2" />
                              Installed
                            </>
                          ) : (
                            <>
                              <Download className="h-4 w-4 mr-2" />
                              Install
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Categories */}
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList className="flex-wrap h-auto gap-1">
              {CATEGORIES.map(cat => (
                <TabsTrigger key={cat.id} value={cat.id} className="gap-1 text-xs">
                  {cat.icon}
                  {cat.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value={selectedCategory} className="mt-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedCategory + searchQuery}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-3"
                >
                  {filteredPlugins.map((plugin, index) => (
                    <motion.div
                      key={plugin.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card className="hover:border-primary/30 transition-colors">
                        <CardContent className="p-4">
                          <div className="flex gap-3">
                            <div className="text-3xl">{plugin.icon}</div>
                            <div className="flex-1 min-w-0 space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h4 className="font-medium text-sm">{plugin.name}</h4>
                                  <p className="text-xs text-muted-foreground">
                                    by {plugin.author} • v{plugin.version}
                                  </p>
                                </div>
                                <Badge variant="outline" className="shrink-0">
                                  {plugin.price === 0 ? 'Free' : `$${plugin.price}`}
                                </Badge>
                              </div>
                              
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {plugin.description}
                              </p>
                              
                              <div className="flex flex-wrap gap-1">
                                {plugin.tags.slice(0, 3).map(tag => (
                                  <Badge key={tag} variant="secondary" className="text-xs px-1.5 py-0">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                              
                              <div className="flex items-center justify-between pt-2">
                                <div className="flex items-center gap-3">
                                  {renderStars(plugin.rating)}
                                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Users className="h-3 w-3" />
                                    {(plugin.downloads / 1000).toFixed(1)}k
                                  </div>
                                </div>
                                <Button
                                  size="sm"
                                  variant={plugin.installed ? "ghost" : "default"}
                                  onClick={() => plugin.installed ? handleUninstall(plugin.id) : handleInstall(plugin.id)}
                                  disabled={installing === plugin.id}
                                  className="h-7"
                                >
                                  {installing === plugin.id ? (
                                    <motion.div
                                      className="h-4 w-4 border-2 border-current border-t-transparent rounded-full"
                                      animate={{ rotate: 360 }}
                                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                    />
                                  ) : plugin.installed ? (
                                    <>
                                      <Check className="h-3 w-3 mr-1" />
                                      Installed
                                    </>
                                  ) : (
                                    <>
                                      <Download className="h-3 w-3 mr-1" />
                                      Install
                                    </>
                                  )}
                                </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </motion.div>
              </AnimatePresence>

              {filteredPlugins.length === 0 && (
                <div className="text-center py-12">
                  <Plug className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                  <h3 className="font-medium">No plugins found</h3>
                  <p className="text-sm text-muted-foreground">
                    Try adjusting your search or category filter
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </ScrollArea>
    </div>
  );
}
