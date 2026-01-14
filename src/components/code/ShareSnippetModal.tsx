import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Lock,
  Users,
  Globe,
  Link2,
  Copy,
  RefreshCw,
  X,
  Check,
  Loader2,
} from 'lucide-react';
import { useSnippetSharing, type SnippetVisibility } from '@/hooks/useSnippetSharing';
import { toast } from 'sonner';

interface ShareSnippetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  snippetId: string;
  snippetName: string;
}

export function ShareSnippetModal({
  open,
  onOpenChange,
  snippetId,
  snippetName,
}: ShareSnippetModalProps) {
  const {
    shareSettings,
    shareLink,
    loading,
    fetchShareSettings,
    updateVisibility,
    addSharedUser,
    removeSharedUser,
    generateShareLink,
    revokeShareLink,
    copyShareLink,
  } = useSnippetSharing(snippetId);
  
  const [newUserEmail, setNewUserEmail] = useState('');
  const [allowDuplicate, setAllowDuplicate] = useState(true);
  const [allowEdit, setAllowEdit] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  
  useEffect(() => {
    if (open) {
      fetchShareSettings();
    }
  }, [open, fetchShareSettings]);
  
  const handleCopyLink = async () => {
    await copyShareLink();
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };
  
  const handleAddUser = async () => {
    if (!newUserEmail.trim()) return;
    // In a real app, you'd look up user by email
    // For now, just show a placeholder behavior
    toast.info('User sharing requires email lookup implementation');
    setNewUserEmail('');
  };
  
  const shareUrl = shareLink 
    ? `${window.location.origin}/snippet/${shareLink.shareToken}`
    : null;
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Share: "{snippetName}"
          </DialogTitle>
        </DialogHeader>
        
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-6 py-4">
            {/* Visibility */}
            <div className="space-y-3">
              <Label>Visibility</Label>
              <RadioGroup
                value={shareSettings?.visibility || 'private'}
                onValueChange={(v) => updateVisibility(v as SnippetVisibility)}
                className="space-y-2"
              >
                <div className="flex items-center space-x-3 p-3 rounded-lg border border-border hover:bg-muted/30">
                  <RadioGroupItem value="private" id="private" />
                  <Label htmlFor="private" className="flex-1 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4" />
                      <span>Private</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">Only you can see this</p>
                  </Label>
                </div>
                
                <div className="flex items-center space-x-3 p-3 rounded-lg border border-border hover:bg-muted/30">
                  <RadioGroupItem value="team" id="team" />
                  <Label htmlFor="team" className="flex-1 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      <span>Team</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">Share with workspace members</p>
                  </Label>
                </div>
                
                <div className="flex items-center space-x-3 p-3 rounded-lg border border-border hover:bg-muted/30">
                  <RadioGroupItem value="public" id="public" />
                  <Label htmlFor="public" className="flex-1 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4" />
                      <span>Public</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">Anyone with link can view</p>
                  </Label>
                </div>
              </RadioGroup>
            </div>
            
            <Separator />
            
            {/* Share with specific people */}
            {shareSettings?.visibility === 'team' && (
              <div className="space-y-3">
                <Label>Share with specific people</Label>
                <div className="flex items-center gap-2">
                  <Input
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="Email address..."
                    className="flex-1"
                  />
                  <Button variant="outline" onClick={handleAddUser} disabled={!newUserEmail.trim()}>
                    Add
                  </Button>
                </div>
                
                {shareSettings.sharedWith.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {shareSettings.sharedWith.map(userId => (
                      <Badge key={userId} variant="secondary" className="gap-1">
                        {userId.slice(0, 8)}...
                        <button onClick={() => removeSharedUser(userId)}>
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
                
                <Separator />
              </div>
            )}
            
            {/* Share Link */}
            {(shareSettings?.visibility === 'public' || shareSettings?.visibility === 'team') && (
              <div className="space-y-3">
                <Label>Share Link</Label>
                <div className="flex items-center gap-2">
                  <Input
                    value={shareUrl || 'Generate a link...'}
                    readOnly
                    className="font-mono text-xs"
                  />
                  {shareUrl ? (
                    <Button variant="outline" size="icon" onClick={handleCopyLink}>
                      {linkCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  ) : (
                    <Button variant="outline" onClick={() => generateShareLink()}>
                      <Link2 className="w-4 h-4 mr-1" />
                      Generate
                    </Button>
                  )}
                </div>
                
                {shareUrl && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-xs text-muted-foreground"
                    onClick={revokeShareLink}
                  >
                    <RefreshCw className="w-3 h-3 mr-1" />
                    Regenerate link
                  </Button>
                )}
              </div>
            )}
            
            {/* Permissions */}
            {shareSettings?.visibility !== 'private' && (
              <div className="space-y-3">
                <Label>Permissions</Label>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Allow others to duplicate</span>
                    <Switch
                      checked={allowDuplicate}
                      onCheckedChange={setAllowDuplicate}
                    />
                  </div>
                  {shareSettings?.visibility === 'team' && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Allow editing (team only)</span>
                      <Switch
                        checked={allowEdit}
                        onCheckedChange={setAllowEdit}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {shareLink && (
              <div className="text-xs text-muted-foreground text-center">
                Viewed {shareLink.viewCount} times
              </div>
            )}
          </div>
        )}
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
