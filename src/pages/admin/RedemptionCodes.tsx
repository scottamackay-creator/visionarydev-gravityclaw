import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Gift,
  Plus,
  Search,
  Copy,
  ToggleLeft,
  Trash2,
  TrendingUp,
  Users,
  Clock,
  ArrowRight,
  Crown,
  Zap,
  Star,
  Calendar,
  Loader2
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { format } from "date-fns";

interface RedemptionCode {
  id: string;
  code: string;
  description: string | null;
  code_type: string;
  benefit_value: Record<string, any>;
  max_uses: number | null;
  current_uses: number;
  max_uses_per_user: number;
  valid_from: string;
  valid_until: string | null;
  new_users_only: boolean;
  required_current_tier: string[] | null;
  campaign_name: string | null;
  campaign_source: string | null;
  is_active: boolean;
  created_at: string;
}

interface CodeRedemption {
  id: string;
  code_id: string;
  user_id: string;
  redeemed_at: string;
  user_tier_before: string | null;
  user_tier_after: string | null;
}

const CODE_TYPES = [
  { value: 'subscription_upgrade', label: 'Subscription Upgrade', icon: Crown },
  { value: 'subscription_discount', label: 'Subscription Discount', icon: TrendingUp },
  { value: 'trial_extension', label: 'Trial Extension', icon: Clock },
  { value: 'feature_unlock', label: 'Feature Unlock', icon: Star },
  { value: 'xp_bonus', label: 'XP Bonus', icon: Zap },
  { value: 'credit_bonus', label: 'Credit Bonus', icon: Gift },
];

export default function RedemptionCodes() {
  const { user } = useAuth();
  const [codes, setCodes] = useState<RedemptionCode[]>([]);
  const [redemptions, setRedemptions] = useState<CodeRedemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("active");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  // New code form state
  const [newCode, setNewCode] = useState({
    code: "",
    description: "",
    code_type: "subscription_upgrade",
    benefit_tier: "pro",
    benefit_duration: 30,
    benefit_amount: 0,
    max_uses: "",
    max_uses_per_user: 1,
    valid_until: "",
    new_users_only: false,
    campaign_name: "",
    campaign_source: ""
  });

  useEffect(() => {
    fetchCodes();
    fetchRedemptions();
  }, []);

  const fetchCodes = async () => {
    try {
      const { data, error } = await supabase
        .from('redemption_codes')
        .select('*')
        .order('created_at', { ascending: false }) as { data: RedemptionCode[] | null, error: any };

      if (error) throw error;
      setCodes(data || []);
    } catch (err) {
      console.error('Error fetching codes:', err);
      toast.error('Failed to load codes');
    } finally {
      setLoading(false);
    }
  };

  const fetchRedemptions = async () => {
    try {
      const { data, error } = await supabase
        .from('code_redemptions')
        .select('*')
        .order('redeemed_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setRedemptions(data || []);
    } catch (err) {
      console.error('Error fetching redemptions:', err);
    }
  };

  const generateRandomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 12; i++) {
      if (i > 0 && i % 4 === 0) code += '-';
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewCode(prev => ({ ...prev, code }));
  };

  const handleCreateCode = async () => {
    if (!newCode.code.trim()) {
      toast.error('Please enter a code');
      return;
    }

    setCreating(true);

    try {
      // Build benefit value based on code type
      let benefitValue: Record<string, any> = {};
      
      switch (newCode.code_type) {
        case 'subscription_upgrade':
          benefitValue = { tier: newCode.benefit_tier, duration_days: newCode.benefit_duration };
          break;
        case 'subscription_discount':
          benefitValue = { discount_percent: newCode.benefit_amount };
          break;
        case 'trial_extension':
          benefitValue = { trial_days: newCode.benefit_duration };
          break;
        case 'xp_bonus':
          benefitValue = { xp_amount: newCode.benefit_amount };
          break;
        case 'credit_bonus':
          benefitValue = { credit_amount: newCode.benefit_amount };
          break;
      }

      const { error } = await supabase
        .from('redemption_codes')
        .insert({
          code: newCode.code.toUpperCase(),
          description: newCode.description || null,
          code_type: newCode.code_type,
          benefit_value: benefitValue,
          max_uses: newCode.max_uses ? parseInt(newCode.max_uses) : null,
          max_uses_per_user: newCode.max_uses_per_user,
          valid_until: newCode.valid_until || null,
          new_users_only: newCode.new_users_only,
          campaign_name: newCode.campaign_name || null,
          campaign_source: newCode.campaign_source || null,
          created_by: user?.id
        });

      if (error) throw error;

      toast.success('Code created successfully!');
      setCreateDialogOpen(false);
      setNewCode({
        code: "",
        description: "",
        code_type: "subscription_upgrade",
        benefit_tier: "pro",
        benefit_duration: 30,
        benefit_amount: 0,
        max_uses: "",
        max_uses_per_user: 1,
        valid_until: "",
        new_users_only: false,
        campaign_name: "",
        campaign_source: ""
      });
      fetchCodes();
    } catch (err) {
      console.error('Error creating code:', err);
      toast.error('Failed to create code');
    } finally {
      setCreating(false);
    }
  };

  const toggleCodeActive = async (codeId: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('redemption_codes')
        .update({ is_active: !isActive })
        .eq('id', codeId);

      if (error) throw error;

      setCodes(prev => prev.map(c => 
        c.id === codeId ? { ...c, is_active: !isActive } : c
      ));
      
      toast.success(isActive ? 'Code disabled' : 'Code enabled');
    } catch (err) {
      console.error('Error toggling code:', err);
      toast.error('Failed to update code');
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('Code copied to clipboard');
  };

  const deleteCode = async (codeId: string) => {
    try {
      const { error } = await supabase
        .from('redemption_codes')
        .delete()
        .eq('id', codeId);

      if (error) throw error;

      setCodes(prev => prev.filter(c => c.id !== codeId));
      toast.success('Code deleted');
    } catch (err) {
      console.error('Error deleting code:', err);
      toast.error('Failed to delete code');
    }
  };

  const filteredCodes = codes.filter(code => {
    const matchesSearch = 
      code.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      code.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      code.campaign_name?.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (activeTab === 'active') return matchesSearch && code.is_active;
    if (activeTab === 'expired') return matchesSearch && !code.is_active;
    return matchesSearch;
  });

  // Stats
  const totalRedemptions = redemptions.length;
  const activeCodesCount = codes.filter(c => c.is_active).length;
  const thisMonthRedemptions = redemptions.filter(r => {
    const date = new Date(r.redeemed_at);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }).length;

  const getCodeTypeInfo = (type: string) => {
    return CODE_TYPES.find(t => t.value === type) || CODE_TYPES[0];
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
            <span className="font-medium text-foreground">Redemption Codes</span>
          </div>
          
          <Button variant="ghost" asChild>
            <Link to="/admin">← Back to Admin</Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid sm:grid-cols-4 gap-4 mb-8">
          <Card className="border-border/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Codes</p>
                  <p className="text-3xl font-bold">{codes.length}</p>
                </div>
                <div className="p-3 rounded-full bg-primary/10">
                  <Gift className="w-6 h-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Codes</p>
                  <p className="text-3xl font-bold">{activeCodesCount}</p>
                </div>
                <div className="p-3 rounded-full bg-green-500/10">
                  <ToggleLeft className="w-6 h-6 text-green-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Redemptions</p>
                  <p className="text-3xl font-bold">{totalRedemptions}</p>
                </div>
                <div className="p-3 rounded-full bg-secondary/10">
                  <Users className="w-6 h-6 text-secondary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">This Month</p>
                  <p className="text-3xl font-bold">{thisMonthRedemptions}</p>
                </div>
                <div className="p-3 rounded-full bg-amber-500/10">
                  <TrendingUp className="w-6 h-6 text-amber-500" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search codes, campaigns..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Create Code
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Redemption Code</DialogTitle>
                <DialogDescription>
                  Create a new promotional or upgrade code
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                {/* Code */}
                <div className="space-y-2">
                  <Label>Code</Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="PROMO2026"
                      value={newCode.code}
                      onChange={(e) => setNewCode(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                      className="font-mono"
                    />
                    <Button variant="outline" onClick={generateRandomCode}>
                      Generate
                    </Button>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    placeholder="Describe what this code does..."
                    value={newCode.description}
                    onChange={(e) => setNewCode(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>

                {/* Code Type */}
                <div className="space-y-2">
                  <Label>Code Type</Label>
                  <Select
                    value={newCode.code_type}
                    onValueChange={(v) => setNewCode(prev => ({ ...prev, code_type: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CODE_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          <div className="flex items-center gap-2">
                            <type.icon className="w-4 h-4" />
                            {type.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Benefit Configuration */}
                {newCode.code_type === 'subscription_upgrade' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Tier</Label>
                      <Select
                        value={newCode.benefit_tier}
                        onValueChange={(v) => setNewCode(prev => ({ ...prev, benefit_tier: v }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pro">Pro</SelectItem>
                          <SelectItem value="enterprise">Enterprise</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Duration (days)</Label>
                      <Input
                        type="number"
                        value={newCode.benefit_duration}
                        onChange={(e) => setNewCode(prev => ({ ...prev, benefit_duration: parseInt(e.target.value) || 0 }))}
                      />
                    </div>
                  </div>
                )}

                {(newCode.code_type === 'xp_bonus' || newCode.code_type === 'credit_bonus' || newCode.code_type === 'subscription_discount') && (
                  <div className="space-y-2">
                    <Label>
                      {newCode.code_type === 'subscription_discount' ? 'Discount %' : 'Amount'}
                    </Label>
                    <Input
                      type="number"
                      value={newCode.benefit_amount}
                      onChange={(e) => setNewCode(prev => ({ ...prev, benefit_amount: parseInt(e.target.value) || 0 }))}
                    />
                  </div>
                )}

                {/* Limits */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Max Uses (blank = unlimited)</Label>
                    <Input
                      type="number"
                      placeholder="100"
                      value={newCode.max_uses}
                      onChange={(e) => setNewCode(prev => ({ ...prev, max_uses: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Max Uses Per User</Label>
                    <Input
                      type="number"
                      value={newCode.max_uses_per_user}
                      onChange={(e) => setNewCode(prev => ({ ...prev, max_uses_per_user: parseInt(e.target.value) || 1 }))}
                    />
                  </div>
                </div>

                {/* Expiry */}
                <div className="space-y-2">
                  <Label>Expires (optional)</Label>
                  <Input
                    type="datetime-local"
                    value={newCode.valid_until}
                    onChange={(e) => setNewCode(prev => ({ ...prev, valid_until: e.target.value }))}
                  />
                </div>

                {/* Campaign */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Campaign Name</Label>
                    <Input
                      placeholder="Spring Promo 2026"
                      value={newCode.campaign_name}
                      onChange={(e) => setNewCode(prev => ({ ...prev, campaign_name: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Source</Label>
                    <Input
                      placeholder="sponsorship, affiliate..."
                      value={newCode.campaign_source}
                      onChange={(e) => setNewCode(prev => ({ ...prev, campaign_source: e.target.value }))}
                    />
                  </div>
                </div>

                {/* New Users Only */}
                <div className="flex items-center gap-2">
                  <Switch
                    checked={newCode.new_users_only}
                    onCheckedChange={(checked) => setNewCode(prev => ({ ...prev, new_users_only: checked }))}
                  />
                  <Label>New users only (accounts &lt; 3 days old)</Label>
                </div>

                <Button onClick={handleCreateCode} disabled={creating} className="w-full">
                  {creating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2" />
                      Create Code
                    </>
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Codes List */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="expired">Disabled</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab}>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : filteredCodes.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Gift className="w-12 h-12 text-muted-foreground/50 mb-4" />
                  <h3 className="text-lg font-medium mb-1">No codes found</h3>
                  <p className="text-sm text-muted-foreground">
                    Create your first promotional code
                  </p>
                </CardContent>
              </Card>
            ) : (
              <ScrollArea className="h-[600px]">
                <div className="space-y-3">
                  {filteredCodes.map(code => {
                    const typeInfo = getCodeTypeInfo(code.code_type);
                    const usagePercent = code.max_uses 
                      ? (code.current_uses / code.max_uses) * 100 
                      : 0;

                    return (
                      <Card key={code.id} className="border-border/50">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <code className="text-lg font-mono font-bold">
                                  {code.code}
                                </code>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => copyCode(code.code)}
                                >
                                  <Copy className="w-3 h-3" />
                                </Button>
                                <Badge variant={code.is_active ? "default" : "secondary"}>
                                  {code.is_active ? "Active" : "Disabled"}
                                </Badge>
                              </div>
                              
                              <p className="text-sm text-muted-foreground mb-2">
                                {code.description || 'No description'}
                              </p>

                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <Badge variant="outline" className="gap-1">
                                  <typeInfo.icon className="w-3 h-3" />
                                  {typeInfo.label}
                                </Badge>
                                
                                <span className="text-muted-foreground">
                                  {code.current_uses}/{code.max_uses || '∞'} uses
                                </span>

                                {code.valid_until && (
                                  <span className="text-muted-foreground flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    Expires {format(new Date(code.valid_until), 'MMM d, yyyy')}
                                  </span>
                                )}

                                {code.campaign_name && (
                                  <Badge variant="secondary" className="text-[10px]">
                                    {code.campaign_name}
                                  </Badge>
                                )}
                              </div>

                              {code.max_uses && (
                                <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                                  <div 
                                    className="h-full bg-primary transition-all"
                                    style={{ width: `${Math.min(usagePercent, 100)}%` }}
                                  />
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <Switch
                                checked={code.is_active}
                                onCheckedChange={() => toggleCodeActive(code.id, code.is_active)}
                              />
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive"
                                onClick={() => deleteCode(code.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </ScrollArea>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
