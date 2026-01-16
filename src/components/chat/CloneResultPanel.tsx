import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Copy, Check, AlertTriangle, ShieldCheck, Palette, Type, 
  Layout, Image, Box, Sparkles, ExternalLink, X 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import type { CloneResult } from '@/hooks/useCloneWebsite';

interface CloneResultPanelProps {
  result: CloneResult;
  currentOriginality: number;
  changesApplied: string[];
  onRecordChange: (changeType: string) => void;
  onApplyCode: (code: string) => void;
  onClose: () => void;
}

const CHANGE_ICONS: Record<string, React.ReactNode> = {
  colors: <Palette className="w-4 h-4" />,
  text: <Type className="w-4 h-4" />,
  images: <Image className="w-4 h-4" />,
  typography: <Type className="w-4 h-4" />,
  layout: <Layout className="w-4 h-4" />,
  components: <Box className="w-4 h-4" />,
};

const CHANGE_TYPES = ['colors', 'text', 'images', 'typography', 'layout', 'components'];

export function CloneResultPanel({
  result,
  currentOriginality,
  changesApplied,
  onRecordChange,
  onApplyCode,
  onClose,
}: CloneResultPanelProps) {
  const [copied, setCopied] = useState(false);
  const canPublish = result.isOwnSite || currentOriginality >= 25;
  
  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(result.generatedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="fixed inset-4 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
    >
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-hidden bg-background border-2">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-full ${result.isOwnSite ? 'bg-green-500/20' : 'bg-amber-500/20'}`}>
              {result.isOwnSite ? (
                <ShieldCheck className="w-5 h-5 text-green-500" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-500" />
              )}
            </div>
            <div>
              <CardTitle className="text-lg">Website Cloned</CardTitle>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <ExternalLink className="w-3 h-3" />
                {result.originalUrl}
              </p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </CardHeader>
        
        <Separator />
        
        <CardContent className="p-4 space-y-4">
          {/* Ownership Status */}
          <div className={`p-3 rounded-lg ${result.isOwnSite ? 'bg-green-500/10 border border-green-500/30' : 'bg-amber-500/10 border border-amber-500/30'}`}>
            <p className={`text-sm font-medium ${result.isOwnSite ? 'text-green-400' : 'text-amber-400'}`}>
              {result.isOwnSite 
                ? "✅ This is YOUR site! Clone with 100% fidelity — no changes required."
                : "⚠️ External site detected. Apply changes to reach 25% originality for legal compliance."}
            </p>
          </div>
          
          {/* Originality Tracker (only for external sites) */}
          {!result.isOwnSite && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Originality Score</span>
                <span className={`text-sm font-bold ${canPublish ? 'text-green-500' : 'text-amber-500'}`}>
                  {currentOriginality}% / 25% required
                </span>
              </div>
              <Progress 
                value={currentOriginality} 
                className="h-2"
              />
              
              {/* Change Checkboxes */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {CHANGE_TYPES.map((type, idx) => {
                  const isApplied = changesApplied.includes(type);
                  return (
                    <Button
                      key={type}
                      variant={isApplied ? 'default' : 'outline'}
                      size="sm"
                      className="justify-start gap-2"
                      onClick={() => onRecordChange(type)}
                      disabled={isApplied}
                    >
                      {isApplied ? (
                        <Check className="w-4 h-4 text-green-500" />
                      ) : (
                        CHANGE_ICONS[type]
                      )}
                      <span className="capitalize">{type}</span>
                      <Badge variant="secondary" className="ml-auto text-xs">
                        +{[5, 8, 5, 4, 6, 5][idx]}%
                      </Badge>
                    </Button>
                  );
                })}
              </div>
            </div>
          )}
          
          {/* Design Analysis */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="text-sm font-medium flex items-center gap-2">
                <Palette className="w-4 h-4" /> Colors Extracted
              </h4>
              <div className="flex flex-wrap gap-2">
                {result.designAnalysis.colors.slice(0, 8).map((color, idx) => (
                  <div
                    key={idx}
                    className="w-8 h-8 rounded-md border shadow-sm cursor-pointer hover:scale-110 transition-transform"
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="text-sm font-medium flex items-center gap-2">
                <Box className="w-4 h-4" /> Components Detected
              </h4>
              <div className="flex flex-wrap gap-1">
                {result.designAnalysis.components.slice(0, 6).map((comp, idx) => (
                  <Badge key={idx} variant="secondary" className="text-xs">
                    {comp}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          
          {/* Generated Code Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium flex items-center gap-2">
                <Sparkles className="w-4 h-4" /> Generated Code
              </h4>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleCopyCode}>
                  {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                  {copied ? 'Copied!' : 'Copy'}
                </Button>
                <Button 
                  size="sm" 
                  onClick={() => onApplyCode(result.generatedCode)}
                  disabled={!canPublish && !result.isOwnSite}
                >
                  Apply to Editor
                </Button>
              </div>
            </div>
            <ScrollArea className="h-40 rounded-md border bg-muted/50">
              <pre className="p-3 text-xs">
                <code>{result.generatedCode.slice(0, 1500)}...</code>
              </pre>
            </ScrollArea>
          </div>
          
          {/* Publish Button */}
          <div className="flex justify-end pt-2">
            <Button
              size="lg"
              disabled={!canPublish}
              className={canPublish ? 'bg-green-600 hover:bg-green-700' : ''}
            >
              {canPublish ? (
                <>
                  <ShieldCheck className="w-4 h-4 mr-2" />
                  Ready to Publish
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Make Changes to Publish
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
