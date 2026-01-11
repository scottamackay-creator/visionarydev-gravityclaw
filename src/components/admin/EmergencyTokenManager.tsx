import { useState, useEffect } from 'react';
import { 
  Key, Plus, Trash2, Copy, Check, Clock, 
  Shield, AlertTriangle, Eye, EyeOff, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

interface EmergencyToken {
  id: string;
  admin_id: string | null;
  expires_at: string;
  used_at: string | null;
  is_single_use: boolean;
  bound_ip: string | null;
  description: string | null;
  created_at: string;
}

export function EmergencyTokenManager() {
  const [tokens, setTokens] = useState<EmergencyToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newPassphrase, setNewPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  // Form state
  const [description, setDescription] = useState('');
  const [expiresIn, setExpiresIn] = useState('24');
  const [isSingleUse, setIsSingleUse] = useState(true);
  const [boundIp, setBoundIp] = useState('');

  const fetchTokens = async () => {
    try {
      const { data, error } = await supabase
        .from('admin_emergency_tokens')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTokens(data as EmergencyToken[]);
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to fetch tokens',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTokens();
  }, []);

  const generatePassphrase = () => {
    const words = [
      'alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot',
      'golf', 'hotel', 'india', 'juliet', 'kilo', 'lima',
      'mike', 'november', 'oscar', 'papa', 'quebec', 'romeo',
      'sierra', 'tango', 'uniform', 'victor', 'whiskey', 'xray',
      'yankee', 'zulu', 'matrix', 'cipher', 'nexus', 'phoenix'
    ];
    const numbers = Math.floor(Math.random() * 9000 + 1000);
    const selected = Array.from({ length: 3 }, () => 
      words[Math.floor(Math.random() * words.length)]
    );
    return `${selected.join('-')}-${numbers}`;
  };

  const hashPassphrase = async (passphrase: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(passphrase);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  };

  const handleCreate = async () => {
    try {
      const passphrase = generatePassphrase();
      const tokenHash = await hashPassphrase(passphrase);
      
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + parseInt(expiresIn));

      const { data: user } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('admin_emergency_tokens')
        .insert({
          token_hash: tokenHash,
          admin_id: user.user?.id,
          expires_at: expiresAt.toISOString(),
          is_single_use: isSingleUse,
          bound_ip: boundIp || null,
          description: description || null,
        });

      if (error) throw error;

      setNewPassphrase(passphrase);
      await fetchTokens();
      
      toast({
        title: 'Token Created',
        description: 'Save the passphrase - it cannot be recovered!',
      });
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to create token',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (tokenId: string) => {
    try {
      const { error } = await supabase
        .from('admin_emergency_tokens')
        .delete()
        .eq('id', tokenId);

      if (error) throw error;
      
      setTokens(prev => prev.filter(t => t.id !== tokenId));
      toast({ title: 'Token deleted' });
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to delete token',
        variant: 'destructive',
      });
    }
  };

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(newPassphrase);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const resetForm = () => {
    setDescription('');
    setExpiresIn('24');
    setIsSingleUse(true);
    setBoundIp('');
    setNewPassphrase('');
    setShowPassphrase(false);
  };

  const getTokenStatus = (token: EmergencyToken) => {
    if (token.used_at) return { label: 'Used', variant: 'secondary' as const };
    if (new Date(token.expires_at) < new Date()) return { label: 'Expired', variant: 'destructive' as const };
    return { label: 'Active', variant: 'default' as const };
  };

  return (
    <Card className="border-zinc-800 bg-zinc-900/50">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-zinc-100">
            <Key className="h-5 w-5 text-red-500" />
            Emergency Access Tokens
          </CardTitle>
          <CardDescription className="text-zinc-500">
            Generate passphrases for backdoor access to the Control Room
          </CardDescription>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={(open) => {
          setCreateDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-red-600 hover:bg-red-700">
              <Plus className="h-4 w-4 mr-2" />
              Generate Token
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-zinc-100">Generate Emergency Token</DialogTitle>
              <DialogDescription className="text-zinc-400">
                Create a passphrase for emergency admin access
              </DialogDescription>
            </DialogHeader>

            {newPassphrase ? (
              <div className="space-y-4 py-4">
                <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
                  <div className="flex items-center gap-2 text-red-400 mb-2">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="font-medium">Save this passphrase now!</span>
                  </div>
                  <p className="text-xs text-zinc-400 mb-3">
                    This passphrase cannot be recovered after closing this dialog.
                  </p>
                  <div className="flex items-center gap-2">
                    <Input
                      type={showPassphrase ? 'text' : 'password'}
                      value={newPassphrase}
                      readOnly
                      className="font-mono bg-zinc-800 border-zinc-700 text-zinc-100"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowPassphrase(!showPassphrase)}
                    >
                      {showPassphrase ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={copyToClipboard}
                      className="border-zinc-700"
                    >
                      {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={() => setCreateDialogOpen(false)} className="w-full">
                    I've Saved the Passphrase
                  </Button>
                </DialogFooter>
              </div>
            ) : (
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label className="text-zinc-300">Description (optional)</Label>
                  <Input
                    placeholder="e.g., Emergency backup for main admin"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="bg-zinc-800 border-zinc-700 text-zinc-100"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-zinc-300">Expires In</Label>
                  <Select value={expiresIn} onValueChange={setExpiresIn}>
                    <SelectTrigger className="bg-zinc-800 border-zinc-700 text-zinc-100">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-800 border-zinc-700">
                      <SelectItem value="1">1 hour</SelectItem>
                      <SelectItem value="24">24 hours</SelectItem>
                      <SelectItem value="168">1 week</SelectItem>
                      <SelectItem value="720">30 days</SelectItem>
                      <SelectItem value="8760">1 year</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-zinc-300">Bind to IP (optional)</Label>
                  <Input
                    placeholder="e.g., 192.168.1.100"
                    value={boundIp}
                    onChange={(e) => setBoundIp(e.target.value)}
                    className="bg-zinc-800 border-zinc-700 text-zinc-100"
                  />
                  <p className="text-xs text-zinc-500">
                    If set, the token can only be used from this IP address
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-zinc-300">Single Use</Label>
                    <p className="text-xs text-zinc-500">
                      Token becomes invalid after first use
                    </p>
                  </div>
                  <Switch
                    checked={isSingleUse}
                    onCheckedChange={setIsSingleUse}
                  />
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setCreateDialogOpen(false)} className="border-zinc-700">
                    Cancel
                  </Button>
                  <Button onClick={handleCreate} className="bg-red-600 hover:bg-red-700">
                    Generate Passphrase
                  </Button>
                </DialogFooter>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent>
        <ScrollArea className="h-[300px]">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-5 w-5 animate-spin text-zinc-500" />
            </div>
          ) : tokens.length === 0 ? (
            <div className="text-center py-8 text-zinc-500">
              <Shield className="h-10 w-10 mx-auto mb-2 opacity-50" />
              <p>No emergency tokens created</p>
            </div>
          ) : (
            <div className="space-y-2">
              {tokens.map((token) => {
                const status = getTokenStatus(token);
                return (
                  <div
                    key={token.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800"
                  >
                    <div className="flex items-center gap-3">
                      <Key className="h-4 w-4 text-zinc-500" />
                      <div>
                        <p className="text-sm font-medium text-zinc-200">
                          {token.description || 'Emergency Token'}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-zinc-500">
                          <Clock className="h-3 w-3" />
                          <span>
                            Expires {formatDistanceToNow(new Date(token.expires_at), { addSuffix: true })}
                          </span>
                          {token.bound_ip && (
                            <>
                              <span>•</span>
                              <span>IP: {token.bound_ip}</span>
                            </>
                          )}
                          {token.is_single_use && (
                            <>
                              <span>•</span>
                              <span>Single use</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={status.variant}>{status.label}</Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(token.id)}
                        className="text-zinc-500 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
