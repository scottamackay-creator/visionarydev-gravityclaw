import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Beaker, Shield, BarChart3, Settings2, Hammer } from 'lucide-react';
import { SyntheticLab as SyntheticLabComponent } from '@/components/synthetics/SyntheticLab';
import { AdminSyntheticsDashboard } from '@/components/admin/synthetics/AdminSyntheticsDashboard';
import { AgentManagement } from '@/components/admin/synthetics/AgentManagement';
import { TestScheduler } from '@/components/admin/synthetics/TestScheduler';
import { CrossProjectAnalytics } from '@/components/admin/synthetics/CrossProjectAnalytics';
import { DailyBuildStats } from '@/components/admin/synthetics/DailyBuildStats';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface Project {
  id: string;
  title: string;
}

export default function SyntheticLabPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    const loadProjects = async () => {
      if (!user) return;

      const { data, error } = await supabase
        .from('projects')
        .select('id, title')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      if (!error && data) {
        setProjects(data);
        if (data.length > 0) {
          setSelectedProjectId(data[0].id);
        }
      }
      setLoading(false);
    };

    loadProjects();
  }, [user]);

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/admin" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">V</span>
              </div>
              <span className="font-bold text-lg text-foreground">VisionaryDev</span>
            </Link>
            <span className="text-muted-foreground">/</span>
            <div className="flex items-center gap-2">
              <Beaker className="w-5 h-5 text-primary" />
              <span className="font-medium text-foreground">Synthetic Lab</span>
            </div>
          </div>
          
          <Button variant="ghost" asChild>
            <Link to="/admin">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Admin
            </Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Admin Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="flex w-full overflow-x-auto scrollbar-hide gap-1">
            <TabsTrigger value="dashboard" className="gap-2 shrink-0">
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="daily-builds" className="gap-2 shrink-0">
              <Hammer className="w-4 h-4" />
              <span className="hidden sm:inline">Daily Builds</span>
            </TabsTrigger>
            <TabsTrigger value="test" className="gap-2 shrink-0">
              <Beaker className="w-4 h-4" />
              <span className="hidden sm:inline">Test Lab</span>
            </TabsTrigger>
            <TabsTrigger value="agents" className="gap-2 shrink-0">
              <Settings2 className="w-4 h-4" />
              <span className="hidden sm:inline">Agents</span>
            </TabsTrigger>
            <TabsTrigger value="schedules" className="gap-2 shrink-0">
              <Settings2 className="w-4 h-4" />
              <span className="hidden sm:inline">Schedules</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-2 shrink-0">
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Analytics</span>
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab - Cross-project overview */}
          <TabsContent value="dashboard">
            <AdminSyntheticsDashboard />
          </TabsContent>

          {/* Daily Builds Tab */}
          <TabsContent value="daily-builds">
            <DailyBuildStats />
          </TabsContent>

          {/* Test Lab Tab - Per-project testing */}
          <TabsContent value="test">
            {/* Project Selector */}
            <Card className="border-border/50 mb-8">
              <CardHeader className="pb-3">
                <CardTitle>Select Project</CardTitle>
                <CardDescription>
                  Choose a project to run synthetic tests on
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <p className="text-muted-foreground">Loading projects...</p>
                ) : projects.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground mb-4">No projects found</p>
                    <Button asChild>
                      <Link to="/dashboard">Create a Project</Link>
                    </Button>
                  </div>
                ) : (
                  <Select
                    value={selectedProjectId || undefined}
                    onValueChange={setSelectedProjectId}
                  >
                    <SelectTrigger className="w-full max-w-md">
                      <SelectValue placeholder="Select a project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projects.map(project => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </CardContent>
            </Card>

            {/* Synthetic Lab */}
            {selectedProjectId && (
              <SyntheticLabComponent
                projectId={selectedProjectId}
                projectTitle={selectedProject?.title}
              />
            )}
          </TabsContent>

          {/* Agents Tab */}
          <TabsContent value="agents">
            <AgentManagement />
          </TabsContent>

          {/* Schedules Tab */}
          <TabsContent value="schedules">
            <TestScheduler />
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics">
            <CrossProjectAnalytics />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
