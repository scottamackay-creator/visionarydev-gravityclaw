import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Users, Monitor, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { formatDistanceToNow } from 'date-fns';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface UserWithSessions {
  user_id: string;
  email: string;
  display_name: string | null;
  session_count: number;
  devices: string[];
  workspace_modes: string[];
  last_activity: string;
}

export function ConcurrentSessionsMonitor() {
  const [users, setUsers] = useState<UserWithSessions[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'multiple'>('multiple');
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);

  const fetchConcurrentSessions = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);
    
    try {
      // Fetch all active sessions with user info
      const { data: sessions, error } = await supabase
        .from('active_sessions')
        .select('user_id, device_name, device_type, workspace_mode, last_activity')
        .order('last_activity', { ascending: false });

      if (error) throw error;
      if (!isMountedRef.current) return;

      // Fetch profiles for user info
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, display_name');

      if (!isMountedRef.current) return;

      // Group sessions by user
      interface ProfileInfo {
        id: string;
        display_name: string | null;
      }
      
      const userSessionMap = new Map<string, {
        sessions: typeof sessions;
        profile: ProfileInfo | null;
      }>();

      sessions?.forEach(session => {
        if (!userSessionMap.has(session.user_id)) {
          const profile = profiles?.find(p => p.id === session.user_id) as ProfileInfo | undefined;
          userSessionMap.set(session.user_id, {
            sessions: [],
            profile: profile || null
          });
        }
        userSessionMap.get(session.user_id)!.sessions.push(session);
      });

      // Convert to array
      const usersWithSessions: UserWithSessions[] = Array.from(userSessionMap.entries()).map(
        ([user_id, data]) => ({
          user_id,
          email: user_id.slice(0, 8) + '...',
          display_name: data.profile?.display_name || null,
          session_count: data.sessions.length,
          devices: data.sessions.map(s => s.device_name || 'Unknown').filter((v, i, a) => a.indexOf(v) === i),
          workspace_modes: data.sessions.map(s => s.workspace_mode || 'primary').filter((v, i, a) => a.indexOf(v) === i),
          last_activity: data.sessions[0]?.last_activity || new Date().toISOString()
        })
      );

      // Sort by session count (descending)
      usersWithSessions.sort((a, b) => b.session_count - a.session_count);

      if (isMountedRef.current) {
        setUsers(usersWithSessions);
      }
    } catch (err) {
      console.error('Error fetching concurrent sessions:', err);
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  // Debounced version for realtime updates
  const debouncedFetch = useCallback(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      fetchConcurrentSessions(false);
    }, 1000); // 1 second debounce for realtime updates
  }, [fetchConcurrentSessions]);

  useEffect(() => {
    isMountedRef.current = true;
    fetchConcurrentSessions(true);
    
    // Subscribe to changes with debounced handler
    const channel = supabase
      .channel('admin-sessions-monitor')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'active_sessions' },
        () => debouncedFetch()
      )
      .subscribe();

    return () => {
      isMountedRef.current = false;
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      supabase.removeChannel(channel);
    };
  }, [fetchConcurrentSessions, debouncedFetch]);

  const filteredUsers = filter === 'multiple' 
    ? users.filter(u => u.session_count > 1)
    : users;

  const multipleSessionUsers = users.filter(u => u.session_count > 1).length;
  const totalSessions = users.reduce((sum, u) => sum + u.session_count, 0);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-48 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden min-w-0">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Concurrent Sessions Monitor
            </CardTitle>
            <CardDescription>
              {totalSessions} total sessions • {multipleSessionUsers} users with multiple devices
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={filter === 'multiple' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('multiple')}
            >
              Multiple only
            </Button>
            <Button
              variant={filter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('all')}
            >
              All users
            </Button>
            <Button variant="ghost" size="icon" onClick={() => fetchConcurrentSessions(true)}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <Monitor className="h-12 w-12 mb-3 opacity-50" />
            <p>No users with multiple sessions</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Sessions</TableHead>
                <TableHead>Devices</TableHead>
                <TableHead>Modes</TableHead>
                <TableHead>Last Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.user_id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {user.display_name || user.email.split('@')[0]}
                      </span>
                      <span className="text-xs text-muted-foreground">{user.email}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.session_count > 2 ? 'destructive' : 'secondary'}>
                      {user.session_count}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {user.devices.slice(0, 2).map((device, i) => (
                        <Tooltip key={i}>
                          <TooltipTrigger>
                            <Badge variant="outline" className="text-xs">
                              {device.split(' on ')[0]}
                            </Badge>
                          </TooltipTrigger>
                          <TooltipContent>{device}</TooltipContent>
                        </Tooltip>
                      ))}
                      {user.devices.length > 2 && (
                        <Badge variant="outline" className="text-xs">
                          +{user.devices.length - 2}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {user.workspace_modes.map((mode, i) => (
                        <Badge 
                          key={i} 
                          variant="outline" 
                          className={`text-xs ${
                            mode === 'security' ? 'border-red-500 text-red-500' :
                            mode === 'monitor' ? 'border-blue-500 text-blue-500' :
                            mode === 'preview' ? 'border-green-500 text-green-500' :
                            ''
                          }`}
                        >
                          {mode}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDistanceToNow(new Date(user.last_activity), { addSuffix: true })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
