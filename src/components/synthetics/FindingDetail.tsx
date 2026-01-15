import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { 
  Bug, 
  Zap, 
  Eye, 
  Shield, 
  AlertTriangle, 
  FileText,
  CheckCircle,
  XCircle,
  Copy,
  Lightbulb
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { SyntheticFinding } from '@/hooks/useSyntheticLab';

interface FindingDetailProps {
  finding: SyntheticFinding;
  onClose: () => void;
  onUpdateStatus?: (findingId: string, status: SyntheticFinding['status']) => void;
}

export function FindingDetail({ finding, onClose, onUpdateStatus }: FindingDetailProps) {
  const getSeverityColor = (severity: SyntheticFinding['severity']) => {
    switch (severity) {
      case 'critical': return 'bg-red-500 text-white';
      case 'high': return 'bg-orange-500 text-white';
      case 'medium': return 'bg-amber-500 text-black';
      case 'low': return 'bg-blue-500 text-white';
      case 'info': return 'bg-muted text-muted-foreground';
    }
  };

  const getTypeIcon = (type: SyntheticFinding['type']) => {
    switch (type) {
      case 'bug': return <Bug className="w-5 h-5" />;
      case 'performance': return <Zap className="w-5 h-5" />;
      case 'accessibility': return <Eye className="w-5 h-5" />;
      case 'security': return <Shield className="w-5 h-5" />;
      case 'ux': return <AlertTriangle className="w-5 h-5" />;
      case 'seo': return <FileText className="w-5 h-5" />;
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const handleStatusChange = (status: SyntheticFinding['status']) => {
    onUpdateStatus?.(finding.id, status);
    onClose();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className={cn(
              "p-2 rounded-lg",
              finding.severity === 'critical' ? 'bg-red-500/10' :
              finding.severity === 'high' ? 'bg-orange-500/10' :
              'bg-muted'
            )}>
              {getTypeIcon(finding.type)}
            </div>
            <div className="flex-1">
              <DialogTitle className="text-lg">{finding.title}</DialogTitle>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={cn("text-xs", getSeverityColor(finding.severity))}>
                  {finding.severity}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {finding.type}
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  Found by {finding.agent_id}
                </Badge>
              </div>
            </div>
          </div>
          <DialogDescription>
            Discovered during synthetic testing
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Description */}
          <div>
            <h4 className="text-sm font-medium text-foreground mb-2">Description</h4>
            <p className="text-sm text-muted-foreground">{finding.description}</p>
          </div>

          {/* Element/Page Info */}
          {(finding.element_selector || finding.page_url) && (
            <div className="grid gap-4">
              {finding.page_url && (
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-2">Page URL</h4>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-xs bg-muted p-2 rounded overflow-x-auto">
                      {finding.page_url}
                    </code>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => copyToClipboard(finding.page_url!)}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
              {finding.element_selector && (
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-2">Element Selector</h4>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-xs bg-muted p-2 rounded overflow-x-auto">
                      {finding.element_selector}
                    </code>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => copyToClipboard(finding.element_selector!)}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* AI Suggestion */}
          {finding.ai_suggestion && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="w-5 h-5 text-primary" />
                <h4 className="text-sm font-medium text-foreground">AI Suggestion</h4>
              </div>
              <p className="text-sm text-muted-foreground">{finding.ai_suggestion}</p>
            </div>
          )}

          {/* Screenshot */}
          {finding.screenshot_url && (
            <div>
              <h4 className="text-sm font-medium text-foreground mb-2">Screenshot</h4>
              <img 
                src={finding.screenshot_url} 
                alt="Finding screenshot"
                className="w-full rounded-lg border border-border"
              />
            </div>
          )}

          <Separator />

          {/* Actions */}
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Status: <span className="font-medium">{finding.status}</span>
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange('wontfix')}
                className="gap-1"
              >
                <XCircle className="w-4 h-4" />
                Won't Fix
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange('confirmed')}
                className="gap-1"
              >
                <CheckCircle className="w-4 h-4" />
                Confirm
              </Button>
              <Button
                size="sm"
                onClick={() => handleStatusChange('fixed')}
                className="gap-1 bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="w-4 h-4" />
                Mark Fixed
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
