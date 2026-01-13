import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  Search, ChevronLeft, Download, Settings, Check,
  BarChart3, SearchIcon, Share2, FileText, Sparkles, Smile,
  Puzzle, Star, Users
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Footer } from '@/components/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

import type { Json } from '@/integrations/supabase/types';

interface Plugin {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  version: string;
  icon_url: string | null;
  is_official: boolean | null;
  installs_count: number;
  rating: number | null;
  manifest: Json | null;
}

interface InstalledPlugin {
  id: string;
  plugin_id: string;
  plugin?: Plugin | null;
  is_active: boolean | null;
}

const iconMap: Record<string, React.ReactNode> = {
  BarChart3: <BarChart3 className="h-6 w-6" />,
  Search: <SearchIcon className="h-6 w-6" />,
  Share2: <Share2 className="h-6 w-6" />,
  FileText: <FileText className="h-6 w-6" />,
  Sparkles: <Sparkles className="h-6 w-6" />,
  Smile: <Smile className="h-6 w-6" />,
};

export default function Plugins() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [plugins, setPlugins] = useState<Plugin[]>([]);
  const [installedPlugins, setInstalledPlugins] = useState<InstalledPlugin[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('browse');
  
  useEffect(() => {
    fetchPlugins();
    if (user) {
      fetchInstalledPlugins();
    }
  }, [user]);
  
  const fetchPlugins = async () => {
    try {
      const { data, error } = await supabase
        .from('plugins')
        .select('*')
        .eq('is_approved', true)
        .order('installs_count', { ascending: false });
      
      if (error) throw error;
      setPlugins(data || []);
    } catch (error) {
      console.error('Error fetching plugins:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const fetchInstalledPlugins = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('user_plugins')
        .select('*, plugin:plugins(*)')
        .eq('user_id', user.id);
      
      if (error) throw error;
      setInstalledPlugins(data || []);
    } catch (error) {
      console.error('Error fetching installed plugins:', error);
    }
  };
  
  const isPluginInstalled = (pluginId: string) => {
    return installedPlugins.some(ip => ip.plugin_id === pluginId);
  };
  
  const getInstalledPlugin = (pluginId: string) => {
    return installedPlugins.find(ip => ip.plugin_id === pluginId);
  };
  
  const handleInstall = async (plugin: Plugin) => {
    if (!user) {
      toast.error('Please sign in to install plugins');
      return;
    }
    
    try {
      const { error } = await supabase
        .from('user_plugins')
        .insert({
          user_id: user.id,
          plugin_id: plugin.id,
          is_active: true,
        });
      
      if (error) throw error;
      
      toast.success(`${plugin.name} installed successfully!`);
      fetchInstalledPlugins();
    } catch (error) {
      console.error('Error installing plugin:', error);
      toast.error('Failed to install plugin');
    }
  };
  
  const handleUninstall = async (plugin: Plugin) => {
    if (!user) return;
    
    try {
      const { error } = await supabase
        .from('user_plugins')
        .delete()
        .eq('user_id', user.id)
        .eq('plugin_id', plugin.id);
      
      if (error) throw error;
      
      toast.success(`${plugin.name} uninstalled`);
      fetchInstalledPlugins();
    } catch (error) {
      console.error('Error uninstalling plugin:', error);
      toast.error('Failed to uninstall plugin');
    }
  };
  
  const handleToggle = async (pluginId: string, isActive: boolean) => {
    if (!user) return;
    
    try {
      const { error } = await supabase
        .from('user_plugins')
        .update({ is_active: isActive })
        .eq('user_id', user.id)
        .eq('plugin_id', pluginId);
      
      if (error) throw error;
      
      toast.success(isActive ? 'Plugin activated' : 'Plugin deactivated');
      fetchInstalledPlugins();
    } catch (error) {
      console.error('Error toggling plugin:', error);
    }
  };
  
  const filteredPlugins = plugins.filter(plugin =>
    plugin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    plugin.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const renderPluginCard = (plugin: Plugin, isInstalled: boolean) => {
    const installed = getInstalledPlugin(plugin.id);
    const iconName = (plugin.manifest as Record<string, unknown>)?.icon as string || 'Puzzle';
    
    return (
      <motion.div
        key={plugin.id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="h-full hover:shadow-lg transition-shadow border-border">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  {iconMap[iconName] || <Puzzle className="h-6 w-6" />}
                </div>
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    {plugin.name}
                    {plugin.is_official && (
                      <Badge variant="secondary" className="text-xs">
                        Official
                      </Badge>
                    )}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">v{plugin.version}</p>
                </div>
              </div>
              
              {isInstalled && installed && (
                <Switch
                  checked={installed.is_active}
                  onCheckedChange={(checked) => handleToggle(plugin.id, checked)}
                />
              )}
            </div>
          </CardHeader>
          
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              {plugin.description}
            </p>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Download className="h-3 w-3" />
                  {plugin.installs_count || 0}
                </span>
                <span className="flex items-center gap-1">
                  <Star className="h-3 w-3" />
                  {plugin.rating || 5.0}
                </span>
              </div>
              
              {isInstalled ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUninstall(plugin)}
                  className="text-destructive hover:text-destructive"
                >
                  Uninstall
                </Button>
              ) : (
                <Button size="sm" onClick={() => handleInstall(plugin)}>
                  <Download className="h-3 w-3 mr-1" />
                  Install
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  };
  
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
            <h1 className="text-lg sm:text-xl font-bold flex items-center gap-2">
              <Puzzle className="h-5 w-5" />
              <span className="hidden xs:inline">{t('plugins.title')}</span>
            </h1>
          </div>
          
          <Button variant="outline" size="sm" className="shrink-0 whitespace-nowrap">
            Submit Plugin
          </Button>
        </div>
      </header>
      
      <main className="container mx-auto px-4 py-8">
        {/* Search */}
        <div className="relative max-w-md mb-8">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search plugins..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        
        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
          <TabsList>
            <TabsTrigger value="browse" className="gap-2">
              <Puzzle className="h-4 w-4" />
              Browse All
            </TabsTrigger>
            <TabsTrigger value="installed" className="gap-2">
              <Check className="h-4 w-4" />
              Installed ({installedPlugins.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="browse" className="mt-6">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Card key={i} className="animate-pulse">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-muted rounded-lg" />
                        <div className="space-y-2">
                          <div className="h-4 bg-muted rounded w-24" />
                          <div className="h-3 bg-muted rounded w-16" />
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="h-12 bg-muted rounded" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPlugins.map((plugin) => 
                  renderPluginCard(plugin, isPluginInstalled(plugin.id))
                )}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="installed" className="mt-6">
            {installedPlugins.length === 0 ? (
              <div className="text-center py-12">
                <Puzzle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No plugins installed</h3>
                <p className="text-muted-foreground mb-4">
                  Browse the marketplace to find useful plugins
                </p>
                <Button onClick={() => setActiveTab('browse')}>
                  Browse Plugins
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {installedPlugins.map((ip) => 
                  ip.plugin && renderPluginCard(ip.plugin as Plugin, true)
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
        
        {/* Developer CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-16 text-center bg-gradient-to-r from-secondary/10 via-secondary/5 to-secondary/10 rounded-2xl p-8 md:p-12"
        >
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            Build Your Own Plugin
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto mb-6">
            Extend VisionaryDev with custom functionality. Our plugin API gives you 
            access to the editor, AI, and more.
          </p>
          <div className="flex gap-4 justify-center">
            <Button variant="outline">
              View Documentation
            </Button>
            <Button>
              Start Building
            </Button>
          </div>
        </motion.div>
      </main>
      
      <Footer />
    </div>
  );
}
