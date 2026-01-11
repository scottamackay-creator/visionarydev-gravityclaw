import { useState, useEffect } from 'react';
import { 
  Terminal, Shield, RefreshCw, Activity, 
  AlertTriangle, Check, X, LogOut,
  Database, Server, Wifi, WifiOff, Key, FileArchive,
  Wand2, Library, Image, Globe, Factory
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useRealFileSystem } from '@/hooks/useRealFileSystem';
import { EmergencyTokenManager } from '@/components/admin/EmergencyTokenManager';
import { SiteBackupRestore } from '@/components/admin/SiteBackupRestore';
import { ContentLibraryManager } from '@/components/admin/ContentLibraryManager';
import { CreationStudio } from '@/components/admin/CreationStudio';
import { MediaLibrary } from '@/components/admin/MediaLibrary';
import { PublishingDashboard } from '@/components/admin/PublishingDashboard';
import { TemplateFactory } from '@/components/admin/TemplateFactory';
import { supabase } from '@/integrations/supabase/client';

interface IsolatedControlRoomProps {
  onLogout: () => void;
  adminId: string;
  expiresAt: Date | null;
}

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'down' | 'checking';
  database: boolean;
  storage: boolean;
  functions: boolean;
  lastChecked: Date | null;
}

interface RecentChange {
  id: string;
  component_path: string;
  status: string;
  created_at: string;
  change_type: string;
}

export function IsolatedControlRoom({ onLogout, adminId, expiresAt }: IsolatedControlRoomProps) {
  const { getSiteHealth, emergencyRollback, deploying } = useRealFileSystem();
  const [health, setHealth] = useState<HealthStatus>({
    status: 'checking',
    database: false,
    storage: false,
    functions: false,
    lastChecked: null,
  });
  const [recentChanges, setRecentChanges] = useState<RecentChange[]>([]);
  const [loading, setLoading] = useState(true);
  const [rollbackCount, setRollbackCount] = useState(1);

  // Check system health
  const checkHealth = async () => {
    setHealth(prev => ({ ...prev, status: 'checking' }));
    
    try {
      // Check database
      const dbCheck = await supabase.from('profiles').select('id').limit(1);
      const dbOk = !dbCheck.error;

      // Check storage
      const storageCheck = await supabase.storage.from('published-projects').list('', { limit: 1 });
      const storageOk = !storageCheck.error;

      // Check functions (via health endpoint)
      const healthResult = await getSiteHealth();
      const functionsOk = healthResult.status !== 'down';

      const allOk = dbOk && storageOk && functionsOk;

      setHealth({
        status: allOk ? 'healthy' : (dbOk ? 'degraded' : 'down'),
        database: dbOk,
        storage: storageOk,
        functions: functionsOk,
        lastChecked: new Date(),
      });
    } catch {
      setHealth(prev => ({
        ...prev,
        status: 'down',
        lastChecked: new Date(),
      }));
    }
  };

  // Fetch recent changes
  const fetchRecentChanges = async () => {
    try {
      const { data } = await supabase
        .from('control_room_changes')
        .select('id, component_path, status, created_at, change_type')
        .order('created_at', { ascending: false })
        .limit(20);

      setRecentChanges((data || []) as RecentChange[]);
    } catch (err) {
      console.error('Failed to fetch changes:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([checkHealth(), fetchRecentChanges()]);
      setLoading(false);
    };
    init();

    // Refresh health every 30 seconds
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleEmergencyRollback = async () => {
    const success = await emergencyRollback(rollbackCount);
    if (success) {
      await fetchRecentChanges();
    }
  };

  const getStatusColor = (status: HealthStatus['status']) => {
    switch (status) {
      case 'healthy': return 'bg-green-500';
      case 'degraded': return 'bg-yellow-500';
      case 'down': return 'bg-red-500';
      default: return 'bg-zinc-500 animate-pulse';
    }
  };

  const timeRemaining = expiresAt 
    ? Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 60000))
    : 0;

  return (
    <div className="min-h-screen bg-black text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/10">
              <Terminal className="h-5 w-5 text-red-500" />
            </div>
            <div>
              <h1 className="font-semibold">Isolated Control Room</h1>
              <p className="text-xs text-zinc-500">Emergency Admin Environment</p>
            </div>
            <Badge className="ml-2 bg-gradient-to-r from-amber-500 to-orange-500">
              GODMODE
            </Badge>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${getStatusColor(health.status)}`} />
              <span className="text-sm text-zinc-400 capitalize">{health.status}</span>
            </div>
            
            <Badge variant="outline" className="border-zinc-700 text-zinc-400">
              {timeRemaining}m remaining
            </Badge>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={onLogout}
              className="text-zinc-400 hover:text-zinc-100"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Exit
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto p-6 space-y-6">
        {/* System Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-zinc-900 border-zinc-800">
            <CardContent className="p-4 flex items-center gap-4">
              <div className={`p-3 rounded-lg ${health.database ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                <Database className={`h-5 w-5 ${health.database ? 'text-green-500' : 'text-red-500'}`} />
              </div>
              <div>
                <p className="text-sm text-zinc-400">Database</p>
                <p className="font-medium">{health.database ? 'Connected' : 'Disconnected'}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900 border-zinc-800">
            <CardContent className="p-4 flex items-center gap-4">
              <div className={`p-3 rounded-lg ${health.storage ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                <Server className={`h-5 w-5 ${health.storage ? 'text-green-500' : 'text-red-500'}`} />
              </div>
              <div>
                <p className="text-sm text-zinc-400">Storage</p>
                <p className="font-medium">{health.storage ? 'Available' : 'Unavailable'}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900 border-zinc-800">
            <CardContent className="p-4 flex items-center gap-4">
              <div className={`p-3 rounded-lg ${health.functions ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                {health.functions ? (
                  <Wifi className="h-5 w-5 text-green-500" />
                ) : (
                  <WifiOff className="h-5 w-5 text-red-500" />
                )}
              </div>
              <div>
                <p className="text-sm text-zinc-400">Edge Functions</p>
                <p className="font-medium">{health.functions ? 'Running' : 'Down'}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="studio" className="space-y-4">
          <TabsList className="bg-zinc-900 border border-zinc-800 flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="studio" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-500/20 data-[state=active]:to-orange-500/20 data-[state=active]:text-amber-400">
              <Wand2 className="h-4 w-4 mr-2" />
              Creation Studio
            </TabsTrigger>
            <TabsTrigger value="library" className="data-[state=active]:bg-zinc-700">
              <Library className="h-4 w-4 mr-2" />
              Library
            </TabsTrigger>
            <TabsTrigger value="media" className="data-[state=active]:bg-zinc-700">
              <Image className="h-4 w-4 mr-2" />
              Media
            </TabsTrigger>
            <TabsTrigger value="publishing" className="data-[state=active]:bg-zinc-700">
              <Globe className="h-4 w-4 mr-2" />
              Publishing
            </TabsTrigger>
            <TabsTrigger value="factory" className="data-[state=active]:bg-zinc-700">
              <Factory className="h-4 w-4 mr-2" />
              Factory
            </TabsTrigger>
            <TabsTrigger value="emergency" className="data-[state=active]:bg-red-500/20 data-[state=active]:text-red-400">
              <AlertTriangle className="h-4 w-4 mr-2" />
              Emergency
            </TabsTrigger>
            <TabsTrigger value="tokens" className="data-[state=active]:bg-zinc-700">
              <Key className="h-4 w-4 mr-2" />
              Tokens
            </TabsTrigger>
            <TabsTrigger value="backup" className="data-[state=active]:bg-zinc-700">
              <FileArchive className="h-4 w-4 mr-2" />
              Backup
            </TabsTrigger>
            <TabsTrigger value="changes" className="data-[state=active]:bg-zinc-700">
              <Activity className="h-4 w-4 mr-2" />
              Changes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="studio" className="space-y-4">
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="p-0" style={{ height: '70vh' }}>
                <CreationStudio />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="library">
            <ContentLibraryManager />
          </TabsContent>

          <TabsContent value="media">
            <MediaLibrary />
          </TabsContent>

          <TabsContent value="publishing">
            <PublishingDashboard />
          </TabsContent>

          <TabsContent value="factory">
            <TemplateFactory />
          </TabsContent>

          <TabsContent value="emergency" className="space-y-4">
            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader>
                <CardTitle className="text-red-400 flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Emergency Rollback
                </CardTitle>
                <CardDescription className="text-zinc-500">
                  Instantly revert recent changes if the site is broken
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-zinc-400">Rollback</span>
                    <select
                      value={rollbackCount}
                      onChange={(e) => setRollbackCount(Number(e.target.value))}
                      className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-sm"
                    >
                      {[1, 2, 3, 5, 10].map(n => (
                        <option key={n} value={n}>{n} change{n > 1 ? 's' : ''}</option>
                      ))}
                    </select>
                  </div>
                  <Button
                    variant="destructive"
                    onClick={handleEmergencyRollback}
                    disabled={deploying}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${deploying ? 'animate-spin' : ''}`} />
                    {deploying ? 'Rolling Back...' : 'Execute Rollback'}
                  </Button>
                </div>

                <Separator className="bg-zinc-800" />

                <div className="flex items-center gap-4">
                  <Button
                    variant="outline"
                    onClick={checkHealth}
                    disabled={health.status === 'checking'}
                    className="border-zinc-700 hover:bg-zinc-800"
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${health.status === 'checking' ? 'animate-spin' : ''}`} />
                    Refresh Health
                  </Button>
                  {health.lastChecked && (
                    <span className="text-xs text-zinc-500">
                      Last checked: {health.lastChecked.toLocaleTimeString()}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tokens">
            <EmergencyTokenManager />
          </TabsContent>

          <TabsContent value="backup">
            <SiteBackupRestore />
          </TabsContent>

          <TabsContent value="changes">
            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Recent Changes</CardTitle>
                  <CardDescription className="text-zinc-500">
                    Control room modifications history
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={fetchRecentChanges}
                  className="text-zinc-400"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {recentChanges.length === 0 ? (
                      <p className="text-zinc-500 text-center py-8">No changes recorded</p>
                    ) : (
                      recentChanges.map((change) => (
                        <div
                          key={change.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800"
                        >
                          <div className="flex items-center gap-3">
                            {change.status === 'deployed' ? (
                              <Check className="h-4 w-4 text-green-500" />
                            ) : change.status === 'failed' ? (
                              <X className="h-4 w-4 text-red-500" />
                            ) : (
                              <Activity className="h-4 w-4 text-yellow-500" />
                            )}
                            <div>
                              <p className="text-sm font-medium">{change.component_path}</p>
                              <p className="text-xs text-zinc-500">
                                {new Date(change.created_at).toLocaleString()}
                              </p>
                            </div>
                          </div>
                          <Badge
                            variant="outline"
                            className={`
                              ${change.status === 'deployed' ? 'border-green-500/50 text-green-400' : ''}
                              ${change.status === 'failed' ? 'border-red-500/50 text-red-400' : ''}
                              ${change.status === 'staged' ? 'border-yellow-500/50 text-yellow-400' : ''}
                              ${change.status === 'rolled_back' ? 'border-zinc-500 text-zinc-400' : ''}
                            `}
                          >
                            {change.status}
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
