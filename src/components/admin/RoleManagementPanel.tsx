import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { 
  Shield, 
  Bug,
  UserPlus,
  UserMinus,
  Search,
  Crown,
  TrendingUp
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { RoleBadge } from "@/components/roles/RoleBadge";
import { formatDistanceToNow } from "date-fns";

interface RoleAssignment {
  id: string;
  userId: string;
  role: string;
  assignedBy: string;
  assignedAt: string;
  tierLevel: number | null;
  status: string;
  cohortId: string | null;
  expiresAt: string | null;
  displayName: string | null;
  email: string | null;
}

export function RoleManagementPanel() {
  const [assignments, setAssignments] = useState<RoleAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [showGrantDialog, setShowGrantDialog] = useState(false);
  const [grantForm, setGrantForm] = useState({
    userEmail: "",
    role: "tester" as "moderator" | "tester",
    cohortId: ""
  });

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    const { data, error } = await supabase
      .from('role_assignments')
      .select(`
        *,
        profiles!role_assignments_user_id_fkey(display_name, email)
      `)
      .order('assigned_at', { ascending: false });

    if (error) {
      console.error('Error fetching role assignments:', error);
      return;
    }

    setAssignments((data || []).map(a => ({
      id: a.id,
      userId: a.user_id,
      role: a.role,
      assignedBy: a.assigned_by,
      assignedAt: a.assigned_at || '',
      tierLevel: a.tier_level,
      status: a.status || 'active',
      cohortId: a.cohort_id,
      expiresAt: a.expires_at,
      displayName: (a.profiles as { display_name?: string | null })?.display_name || null,
      email: (a.profiles as { email?: string | null })?.email || null
    })));
    setLoading(false);
  };

  const handleGrantRole = async () => {
    if (!grantForm.userEmail) {
      toast.error('Please enter a user email');
      return;
    }

    // Find user by email - using any to avoid TypeScript deep recursion issue
    const { data: profile } = await (supabase as any)
      .from('profiles')
      .select('user_id')
      .eq('email', grantForm.userEmail)
      .maybeSingle() as { data: { user_id: string } | null, error: any };

    if (!profile) {
      toast.error('User not found');
      return;
    }

    // Check if user already has this role
    const existing = assignments.find(
      a => a.userId === profile.user_id && a.role === grantForm.role && a.status === 'active'
    );

    if (existing) {
      toast.error('User already has this role');
      return;
    }

    // Get current admin
    const { data: { user: currentUser } } = await supabase.auth.getUser();

    // Create role assignment
    const { error } = await supabase
      .from('role_assignments')
      .insert({
        user_id: profile.user_id,
        role: grantForm.role,
        assigned_by: currentUser?.id || '',
        tier_level: grantForm.role === 'moderator' ? 1 : null,
        cohort_id: grantForm.role === 'tester' ? grantForm.cohortId || null : null,
        expires_at: grantForm.role === 'tester' ? 
          new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString() : null
      });

    if (error) {
      toast.error('Failed to grant role', { description: error.message });
      return;
    }

    // Also add to user_roles table
    await supabase
      .from('user_roles')
      .upsert({
        user_id: profile.user_id,
        role: grantForm.role
      }, { onConflict: 'user_id,role' });

    toast.success(`${grantForm.role} role granted successfully`);
    setShowGrantDialog(false);
    setGrantForm({ userEmail: "", role: "tester", cohortId: "" });
    fetchAssignments();
  };

  const handleRevokeRole = async (assignment: RoleAssignment) => {
    const { error } = await supabase
      .from('role_assignments')
      .update({ status: 'revoked' })
      .eq('id', assignment.id);

    if (error) {
      toast.error('Failed to revoke role');
      return;
    }

    // Remove from user_roles - cast role to proper type
    await supabase
      .from('user_roles')
      .delete()
      .eq('user_id', assignment.userId)
      .eq('role', assignment.role as 'admin' | 'moderator' | 'tester' | 'user');

    toast.success('Role revoked');
    fetchAssignments();
  };

  const handlePromoteTier = async (assignment: RoleAssignment) => {
    if (assignment.role !== 'moderator' || !assignment.tierLevel || assignment.tierLevel >= 4) return;

    const { error } = await supabase
      .from('role_assignments')
      .update({ tier_level: assignment.tierLevel + 1 })
      .eq('id', assignment.id);

    if (error) {
      toast.error('Failed to promote');
      return;
    }

    toast.success(`Promoted to Guardian ${['I', 'II', 'III', 'Elite'][assignment.tierLevel]}`);
    fetchAssignments();
  };

  const filteredAssignments = assignments.filter(a => {
    const matchesSearch = 
      a.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === 'all' || a.role === filterRole;
    return matchesSearch && matchesRole && a.status === 'active';
  });

  const moderators = filteredAssignments.filter(a => a.role === 'moderator');
  const testers = filteredAssignments.filter(a => a.role === 'tester');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Role Management</h2>
          <p className="text-muted-foreground">Manage Moderators and Testers</p>
        </div>
        <Dialog open={showGrantDialog} onOpenChange={setShowGrantDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <UserPlus className="w-4 h-4" />
              Grant Role
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Grant Role</DialogTitle>
              <DialogDescription>
                Assign a moderator or tester role to a user
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>User Email</Label>
                <Input 
                  placeholder="user@example.com"
                  value={grantForm.userEmail}
                  onChange={(e) => setGrantForm({ ...grantForm, userEmail: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select 
                  value={grantForm.role} 
                  onValueChange={(v) => setGrantForm({ ...grantForm, role: v as "moderator" | "tester" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="moderator">
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-purple-500" />
                        Moderator (Guardian)
                      </div>
                    </SelectItem>
                    <SelectItem value="tester">
                      <div className="flex items-center gap-2">
                        <Bug className="w-4 h-4 text-cyan-500" />
                        Official Tester (Pioneer)
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {grantForm.role === 'tester' && (
                <div className="space-y-2">
                  <Label>Cohort ID (optional)</Label>
                  <Input 
                    placeholder="2026-Q1"
                    value={grantForm.cohortId}
                    onChange={(e) => setGrantForm({ ...grantForm, cohortId: e.target.value })}
                  />
                </div>
              )}
              <Button onClick={handleGrantRole} className="w-full">
                Grant Role
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/10">
                <Shield className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{moderators.length}</p>
                <p className="text-xs text-muted-foreground">Active Moderators</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyan-500/10">
                <Bug className="w-5 h-5 text-cyan-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{testers.length}</p>
                <p className="text-xs text-muted-foreground">Active Testers</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Crown className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {moderators.filter(m => m.tierLevel && m.tierLevel >= 3).length}
                </p>
                <p className="text-xs text-muted-foreground">Senior Guardians</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/10">
                <TrendingUp className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {assignments.filter(a => a.status === 'graduated').length}
                </p>
                <p className="text-xs text-muted-foreground">Graduated</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={filterRole} onValueChange={setFilterRole}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="moderator">Moderators</SelectItem>
            <SelectItem value="tester">Testers</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Role Tables */}
      <Tabs defaultValue="moderators">
        <TabsList>
          <TabsTrigger value="moderators" className="gap-2">
            <Shield className="w-4 h-4" />
            Moderators ({moderators.length})
          </TabsTrigger>
          <TabsTrigger value="testers" className="gap-2">
            <Bug className="w-4 h-4" />
            Testers ({testers.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="moderators">
          <Card className="border-border/50">
            <ScrollArea className="h-[400px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Tier</TableHead>
                    <TableHead>Assigned</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center">Loading...</TableCell>
                    </TableRow>
                  ) : moderators.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">
                        No moderators found
                      </TableCell>
                    </TableRow>
                  ) : (
                    moderators.map((mod) => (
                      <TableRow key={mod.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{mod.displayName || 'Unknown'}</p>
                            <p className="text-xs text-muted-foreground">{mod.email}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <RoleBadge role="moderator" tierLevel={mod.tierLevel || 1} size="sm" />
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(mod.assignedAt), { addSuffix: true })}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {mod.tierLevel && mod.tierLevel < 4 && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handlePromoteTier(mod)}
                              >
                                Promote
                              </Button>
                            )}
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="text-destructive"
                              onClick={() => handleRevokeRole(mod)}
                            >
                              <UserMinus className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </Card>
        </TabsContent>

        <TabsContent value="testers">
          <Card className="border-border/50">
            <ScrollArea className="h-[400px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Cohort</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center">Loading...</TableCell>
                    </TableRow>
                  ) : testers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">
                        No testers found
                      </TableCell>
                    </TableRow>
                  ) : (
                    testers.map((tester) => (
                      <TableRow key={tester.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{tester.displayName || 'Unknown'}</p>
                            <p className="text-xs text-muted-foreground">{tester.email}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{tester.cohortId || 'No cohort'}</Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {tester.expiresAt ? 
                            formatDistanceToNow(new Date(tester.expiresAt), { addSuffix: true }) :
                            'Never'
                          }
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                // Promote to moderator logic
                                setGrantForm({ userEmail: tester.email || '', role: 'moderator', cohortId: '' });
                                setShowGrantDialog(true);
                              }}
                            >
                              → Guardian
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="text-destructive"
                              onClick={() => handleRevokeRole(tester)}
                            >
                              <UserMinus className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
