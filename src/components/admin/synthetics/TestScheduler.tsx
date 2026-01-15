import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue 
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import { 
  Calendar, 
  Clock, 
  Play, 
  Trash2, 
  Plus,
  Settings,
  AlertTriangle
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSyntheticAdminControls } from "@/hooks/useSyntheticAdminControls";
import { format } from "date-fns";
import { toast } from "sonner";

interface SyntheticSchedule {
  id: string;
  project_id: string;
  enabled: boolean;
  schedule_type: string;
  cron_expression?: string;
  agents: string[];
  focus_areas: string[];
  alert_threshold: number;
  last_run_at?: string;
  next_run_at?: string;
  created_at: string;
}

interface TestSchedulerProps {
  schedules?: SyntheticSchedule[];
}

interface Project {
  id: string;
  title: string;
}

export function TestScheduler({ schedules: initialSchedules }: TestSchedulerProps = {}) {
  const { createSchedule, updateSchedule, deleteSchedule, triggerScheduledRun, fetchSchedules } = useSyntheticAdminControls();
  const [schedules, setSchedules] = useState<SyntheticSchedule[]>(initialSchedules || []);
  const [projects, setProjects] = useState<Project[]>([]);
  const [creating, setCreating] = useState(false);
  const [newSchedule, setNewSchedule] = useState({
    project_id: '',
    schedule_type: 'daily',
    alert_threshold: 70,
    agents: [] as string[],
    focus_areas: [] as string[]
  });
  const [running, setRunning] = useState<string | null>(null);
  const [loading, setLoading] = useState(!initialSchedules);

  useEffect(() => {
    if (initialSchedules) {
      setSchedules(initialSchedules);
    }
  }, [initialSchedules]);

  useEffect(() => {
    loadProjects();
    if (!initialSchedules) {
      loadSchedules();
    }
  }, []);

  const loadSchedules = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('synthetic_schedules')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        setSchedules(data as SyntheticSchedule[]);
      }
    } catch (err) {
      console.error('Failed to load schedules:', err);
    }
    setLoading(false);
  };

  const loadProjects = async () => {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('id, title')
        .order('title');

      if (error) throw error;
      setProjects(data || []);
    } catch (err) {
      console.error('Failed to load projects:', err);
    }
  };

  const handleCreate = async () => {
    if (!newSchedule.project_id) {
      toast.error('Please select a project');
      return;
    }

    const result = await createSchedule(newSchedule.project_id, {
      schedule_type: newSchedule.schedule_type,
      alert_threshold: newSchedule.alert_threshold,
      agents: newSchedule.agents,
      focus_areas: newSchedule.focus_areas,
      enabled: true
    });

    if (result) {
      toast.success('Schedule created');
      setCreating(false);
      setNewSchedule({
        project_id: '',
        schedule_type: 'daily',
        alert_threshold: 70,
        agents: [],
        focus_areas: []
      });
      await fetchSchedules();
    } else {
      toast.error('Failed to create schedule');
    }
  };

  const handleToggle = async (scheduleId: string, enabled: boolean) => {
    const success = await updateSchedule(scheduleId, { enabled });
    if (success) {
      setSchedules(prev => 
        prev.map(s => s.id === scheduleId ? { ...s, enabled } : s)
      );
    }
  };

  const handleDelete = async (scheduleId: string) => {
    if (!confirm('Delete this schedule?')) return;
    
    const success = await deleteSchedule(scheduleId);
    if (success) {
      setSchedules(prev => prev.filter(s => s.id !== scheduleId));
      toast.success('Schedule deleted');
    }
  };

  const handleTrigger = async (scheduleId: string) => {
    setRunning(scheduleId);
    const success = await triggerScheduledRun(scheduleId);
    setRunning(null);
    
    if (success) {
      toast.success('Test run started');
      await fetchSchedules();
    } else {
      toast.error('Failed to start test run');
    }
  };

  const getScheduleTypeLabel = (type: string) => {
    switch (type) {
      case 'daily': return 'Daily';
      case 'weekly': return 'Weekly';
      case 'on_publish': return 'On Publish';
      case 'manual': return 'Manual';
      default: return type;
    }
  };

  const getProjectName = (projectId: string) => {
    const project = projects.find(p => p.id === projectId);
    return project?.title || 'Unknown Project';
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Scheduled Tests
              </CardTitle>
              <CardDescription>
                Configure recurring synthetic tests for projects
              </CardDescription>
            </div>
            <Button onClick={() => setCreating(true)}>
              <Plus className="w-4 h-4 mr-2" />
              New Schedule
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {schedules.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Calendar className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No scheduled tests configured</p>
              <Button 
                variant="outline" 
                className="mt-4"
                onClick={() => setCreating(true)}
              >
                Create First Schedule
              </Button>
            </div>
          ) : (
            schedules.map((schedule) => (
              <div
                key={schedule.id}
                className={`p-4 rounded-lg border bg-card ${
                  schedule.enabled ? '' : 'opacity-60'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">
                        {getProjectName(schedule.project_id)}
                      </h3>
                      <Badge variant={schedule.enabled ? 'default' : 'secondary'}>
                        {getScheduleTypeLabel(schedule.schedule_type)}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      {schedule.last_run_at && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Last: {format(new Date(schedule.last_run_at), 'MMM d, HH:mm')}
                        </span>
                      )}
                      {schedule.next_run_at && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Next: {format(new Date(schedule.next_run_at), 'MMM d, HH:mm')}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Alert: &lt;{schedule.alert_threshold}%
                      </span>
                    </div>

                    {schedule.agents.length > 0 && (
                      <div className="flex gap-1 mt-2">
                        {schedule.agents.map(agent => (
                          <Badge key={agent} variant="outline" className="text-xs">
                            {agent}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleTrigger(schedule.id)}
                      disabled={running === schedule.id}
                    >
                      <Play className={`w-4 h-4 ${running === schedule.id ? 'animate-pulse' : ''}`} />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => handleDelete(schedule.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <Switch
                      checked={schedule.enabled}
                      onCheckedChange={(checked) => handleToggle(schedule.id, checked)}
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Scheduled Test</DialogTitle>
            <DialogDescription>
              Set up recurring synthetic tests for a project
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Project</Label>
              <Select
                value={newSchedule.project_id}
                onValueChange={(value) => 
                  setNewSchedule(prev => ({ ...prev, project_id: value }))
                }
              >
                <SelectTrigger>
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
            </div>

            <div className="space-y-2">
              <Label>Schedule Type</Label>
              <Select
                value={newSchedule.schedule_type}
                onValueChange={(value) => 
                  setNewSchedule(prev => ({ ...prev, schedule_type: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily (3 AM)</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="on_publish">On Publish</SelectItem>
                  <SelectItem value="manual">Manual Only</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Alert Threshold (%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={newSchedule.alert_threshold}
                onChange={(e) => 
                  setNewSchedule(prev => ({ 
                    ...prev, 
                    alert_threshold: parseInt(e.target.value) || 70 
                  }))
                }
              />
              <p className="text-xs text-muted-foreground">
                Send alert if score falls below this threshold
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate}>
              Create Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}