import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SubscriptionBadge } from "@/components/ui/subscription-badge";
import { toast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Users, 
  Search, 
  MoreHorizontal, 
  Shield, 
  Crown, 
  Sparkles,
  RefreshCw
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

type SubscriptionTier = 'free' | 'pro' | 'enterprise';
type AppRole = 'admin' | 'moderator' | 'user';

interface UserProfile {
  id: string;
  user_id: string;
  display_name: string | null;
  subscription_tier: SubscriptionTier;
  is_lifetime_subscription: boolean;
  created_at: string;
}

interface UserRole {
  user_id: string;
  role: AppRole;
}

interface UserData {
  profile: UserProfile;
  role: AppRole;
}

export default function UserManagement() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTier, setFilterTier] = useState<string>("all");

  const fetchUsers = async () => {
    setLoading(true);
    try {
      // Fetch all profiles
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (profilesError) throw profilesError;

      // Fetch all user roles
      const { data: roles, error: rolesError } = await supabase
        .from("user_roles")
        .select("*");

      if (rolesError) throw rolesError;

      // Combine data
      const rolesMap = new Map(roles?.map(r => [r.user_id, r.role as AppRole]) || []);
      
      const combinedUsers: UserData[] = (profiles || []).map(profile => ({
        profile: profile as UserProfile,
        role: rolesMap.get(profile.user_id) || 'user'
      }));

      setUsers(combinedUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast({
        title: "Error fetching users",
        description: "Could not load user data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const updateUserRole = async (userId: string, newRole: AppRole) => {
    try {
      // Use server-side role management via edge function for defense-in-depth
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-user-role`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({
            action: 'update_role',
            targetUserId: userId,
            newRole
          })
        }
      );

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to update role');
      }

      setUsers(users.map(u => 
        u.profile.user_id === userId 
          ? { ...u, role: newRole } 
          : u
      ));
      toast({ title: "Role updated successfully" });
    } catch (error: any) {
      toast({
        title: "Error updating role",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const updateUserSubscription = async (
    userId: string, 
    tier: SubscriptionTier, 
    isLifetime: boolean = false
  ) => {
    const { error } = await supabase
      .from("profiles")
      .update({ 
        subscription_tier: tier,
        is_lifetime_subscription: isLifetime,
        subscription_expires_at: isLifetime ? null : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      })
      .eq("user_id", userId);

    if (error) {
      toast({
        title: "Error updating subscription",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setUsers(users.map(u => 
        u.profile.user_id === userId 
          ? { 
              ...u, 
              profile: { 
                ...u.profile, 
                subscription_tier: tier, 
                is_lifetime_subscription: isLifetime 
              } 
            } 
          : u
      ));
      toast({ title: "Subscription updated successfully" });
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = !searchQuery || 
      u.profile.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.profile.user_id.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTier = filterTier === "all" || u.profile.subscription_tier === filterTier;
    
    return matchesSearch && matchesTier;
  });

  const getRoleBadgeVariant = (role: AppRole) => {
    switch (role) {
      case 'admin': return 'destructive';
      case 'moderator': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">V</span>
              </div>
              <span className="font-bold text-lg text-foreground">VisionaryDev</span>
            </Link>
            <span className="text-muted-foreground">/</span>
            <Link to="/admin" className="text-muted-foreground hover:text-foreground">Admin</Link>
            <span className="text-muted-foreground">/</span>
            <span className="font-medium text-foreground">Users</span>
          </div>
          
          <Button variant="ghost" asChild>
            <Link to="/admin">← Back to Admin</Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
              <Users className="w-8 h-8" />
              User Management
            </h1>
            <p className="text-muted-foreground">
              Manage user roles and subscription tiers
            </p>
          </div>
          <Button onClick={fetchUsers} variant="outline" className="gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Filters */}
        <Card className="mb-6 border-border/50">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterTier} onValueChange={setFilterTier}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Filter by tier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tiers</SelectItem>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="pro">Pro</SelectItem>
                  <SelectItem value="enterprise">Enterprise</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle>Users ({filteredUsers.length})</CardTitle>
            <CardDescription>
              Click on a user's role or subscription to modify
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Subscription</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  ) : filteredUsers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        No users found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredUsers.map((user) => (
                      <TableRow key={user.profile.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">
                              {user.profile.display_name || 'Unnamed User'}
                            </p>
                            <p className="text-xs text-muted-foreground font-mono">
                              {user.profile.user_id.slice(0, 8)}...
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getRoleBadgeVariant(user.role)}>
                            {user.role === 'admin' && <Shield className="w-3 h-3 mr-1" />}
                            {user.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <SubscriptionBadge 
                            tier={user.profile.subscription_tier} 
                            isLifetime={user.profile.is_lifetime_subscription}
                            size="sm"
                          />
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {new Date(user.profile.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem 
                                onClick={() => updateUserRole(user.profile.user_id, 'admin')}
                                className="gap-2"
                              >
                                <Shield className="w-4 h-4" />
                                Make Admin
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => updateUserRole(user.profile.user_id, 'moderator')}
                              >
                                Make Moderator
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => updateUserRole(user.profile.user_id, 'user')}
                              >
                                Make User
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                onClick={() => updateUserSubscription(user.profile.user_id, 'enterprise', true)}
                                className="gap-2"
                              >
                                <Crown className="w-4 h-4 text-amber-500" />
                                Grant Enterprise Lifetime
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => updateUserSubscription(user.profile.user_id, 'pro', false)}
                                className="gap-2"
                              >
                                <Sparkles className="w-4 h-4 text-primary" />
                                Grant Pro (1 year)
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => updateUserSubscription(user.profile.user_id, 'free', false)}
                              >
                                Reset to Free
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
