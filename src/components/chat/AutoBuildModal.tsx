import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Wand2, 
  Loader2, 
  Check, 
  AlertCircle,
  ChevronRight,
  Play,
  Pause,
  RotateCcw
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Section {
  order: number;
  name: string;
  type: string;
  status: 'pending' | 'building' | 'complete' | 'error';
  prompt: string;
  result?: {
    html: string;
    css: string;
  };
}

interface AutoBuildModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: (sections: Section[]) => void;
}

export function AutoBuildModal({ open, onOpenChange, onComplete }: AutoBuildModalProps) {
  const [brief, setBrief] = useState("");
  const [style, setStyle] = useState("");
  const [isBuilding, setIsBuilding] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [sections, setSections] = useState<Section[]>([]);
  const [currentSection, setCurrentSection] = useState(0);
  const [progress, setProgress] = useState(0);

  const startBuild = async () => {
    if (!brief.trim()) {
      toast.error("Please enter a project brief");
      return;
    }

    setIsBuilding(true);
    setIsPaused(false);
    setProgress(0);

    try {
      // Get build plan from edge function
      const response = await fetch(
        'https://didqlskmpdqtjhlghwir.supabase.co/functions/v1/auto-build',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ brief, style }),
        }
      );

      if (!response.ok) throw new Error('Failed to create build plan');

      const data = await response.json();
      const buildSections = data.buildPlan.sections as Section[];
      setSections(buildSections);

      // Build each section
      for (let i = 0; i < buildSections.length; i++) {
        if (isPaused) {
          await new Promise(resolve => {
            const checkPause = setInterval(() => {
              if (!isPaused) {
                clearInterval(checkPause);
                resolve(undefined);
              }
            }, 100);
          });
        }

        setCurrentSection(i);
        setSections(prev => prev.map((s, idx) => 
          idx === i ? { ...s, status: 'building' } : s
        ));

        // Call AI to build this section
        const sectionResult = await buildSection(buildSections[i], data.masterPrompt);
        
        setSections(prev => prev.map((s, idx) => 
          idx === i ? { ...s, status: 'complete', result: sectionResult } : s
        ));
        
        setProgress(((i + 1) / buildSections.length) * 100);
      }

      toast.success("Build complete! All sections generated.");
      
    } catch (error) {
      console.error('Auto-build error:', error);
      toast.error("Build failed. Please try again.");
      setSections(prev => prev.map((s, idx) => 
        idx === currentSection ? { ...s, status: 'error' } : s
      ));
    } finally {
      setIsBuilding(false);
    }
  };

  const buildSection = async (section: Section, masterPrompt: string): Promise<{ html: string; css: string }> => {
    // Route through our own edge function instead of Lovable gateway
    const response = await fetch('https://didqlskmpdqtjhlghwir.supabase.co/functions/v1/grok-chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: masterPrompt },
          { role: 'user', content: section.prompt }
        ],
        persona: 'control-room',
        context: { mode: 'create', section: section.name }
      }),
    });

    if (!response.ok) throw new Error(`Failed to build ${section.name}`);

    const data = await response.json();
    const content = data.response || '';

    // Extract HTML and CSS from response
    const htmlMatch = content.match(/```html([\s\S]*?)```/);
    const cssMatch = content.match(/```css([\s\S]*?)```/);

    return {
      html: htmlMatch ? htmlMatch[1].trim() : content,
      css: cssMatch ? cssMatch[1].trim() : '',
    };
  };

  const handleComplete = () => {
    onComplete(sections.filter(s => s.status === 'complete'));
    onOpenChange(false);
    setBrief("");
    setStyle("");
    setSections([]);
    setProgress(0);
  };

  const resetBuild = () => {
    setIsBuilding(false);
    setIsPaused(false);
    setSections([]);
    setCurrentSection(0);
    setProgress(0);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" />
            Autonomous Build Mode
          </DialogTitle>
        </DialogHeader>

        {!isBuilding && sections.length === 0 ? (
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Project Brief</label>
              <Textarea
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                placeholder="Describe your project in detail. E.g., 'A SaaS landing page for a project management tool targeting small businesses. Should highlight ease of use, integrations, and affordable pricing.'"
                rows={4}
                className="resize-none"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Style Direction (Optional)</label>
              <Textarea
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                placeholder="E.g., 'Modern and minimal with a purple/blue gradient theme, rounded corners, subtle animations'"
                rows={2}
                className="resize-none"
              />
            </div>

            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="font-medium text-sm mb-2">What will be built:</h4>
              <div className="flex flex-wrap gap-2">
                {['Navigation', 'Hero', 'Features', 'How It Works', 'Testimonials', 'Pricing', 'CTA', 'Footer'].map(section => (
                  <Badge key={section} variant="secondary">{section}</Badge>
                ))}
              </div>
            </div>

            <Button onClick={startBuild} className="w-full" size="lg">
              <Play className="h-4 w-4 mr-2" />
              Start Autonomous Build
            </Button>
          </div>
        ) : (
          <div className="space-y-4 py-4">
            {/* Progress */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Building...</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>

            {/* Sections list */}
            <ScrollArea className="h-64">
              <div className="space-y-2">
                {sections.map((section, idx) => (
                  <div
                    key={section.name}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-lg border transition-colors",
                      section.status === 'building' && "border-primary bg-primary/5",
                      section.status === 'complete' && "border-green-500/50 bg-green-500/5",
                      section.status === 'error' && "border-destructive/50 bg-destructive/5",
                      section.status === 'pending' && "border-border"
                    )}
                  >
                    <div className="flex-shrink-0">
                      {section.status === 'pending' && (
                        <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30" />
                      )}
                      {section.status === 'building' && (
                        <Loader2 className="w-5 h-5 text-primary animate-spin" />
                      )}
                      {section.status === 'complete' && (
                        <Check className="w-5 h-5 text-green-500" />
                      )}
                      {section.status === 'error' && (
                        <AlertCircle className="w-5 h-5 text-destructive" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{section.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{section.type}</p>
                    </div>
                    <ChevronRight className={cn(
                      "w-4 h-4 text-muted-foreground transition-transform",
                      section.status === 'building' && "text-primary"
                    )} />
                  </div>
                ))}
              </div>
            </ScrollArea>

            {/* Controls */}
            <div className="flex gap-2">
              {isBuilding ? (
                <>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsPaused(!isPaused)}
                    className="flex-1"
                  >
                    {isPaused ? (
                      <>
                        <Play className="h-4 w-4 mr-2" />
                        Resume
                      </>
                    ) : (
                      <>
                        <Pause className="h-4 w-4 mr-2" />
                        Pause
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={resetBuild}>
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" onClick={resetBuild} className="flex-1">
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Start Over
                  </Button>
                  <Button onClick={handleComplete} className="flex-1">
                    <Check className="h-4 w-4 mr-2" />
                    Use Results
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
