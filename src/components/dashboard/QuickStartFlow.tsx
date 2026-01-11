import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Sparkles, 
  ArrowRight, 
  ArrowLeft, 
  Rocket,
  Zap,
  Check,
  Loader2 
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { CATEGORY_TEMPLATES, type CategoryTemplate } from '@/data/categoryTemplates';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface QuickStartFlowProps {
  onClose: () => void;
  onProjectCreated: (projectId: string) => void;
}

type Step = 'category' | 'customize' | 'launch';

const CATEGORY_ICONS: Record<string, string> = {
  saas: '💻',
  ecommerce: '🛒',
  portfolio: '🎨',
  social: '💬',
  fitness: '💪',
  education: '📚',
  finance: '💰',
  travel: '✈️',
  food: '🍕',
  media: '🎬',
  productivity: '📋',
  healthcare: '🏥',
};

export function QuickStartFlow({ onClose, onProjectCreated }: QuickStartFlowProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('category');
  const [selectedTemplate, setSelectedTemplate] = useState<CategoryTemplate | null>(null);
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleSelectTemplate = (template: CategoryTemplate) => {
    setSelectedTemplate(template);
    setProjectName(`My ${template.name}`);
    setStep('customize');
  };

  const handleBack = () => {
    if (step === 'customize') {
      setStep('category');
    } else if (step === 'launch') {
      setStep('customize');
    }
  };

  const handleLaunch = async () => {
    if (!user || !selectedTemplate) return;

    setIsCreating(true);
    try {
      // Create chat session first
      const { data: sessionData, error: sessionError } = await supabase
        .from('chat_sessions')
        .insert({
          user_id: user.id,
          title: projectName || `My ${selectedTemplate.name}`,
          persona: 'beginner',
          session_type: 'project'
        })
        .select()
        .single();

      if (sessionError) throw sessionError;

      // Create project with template context
      const templateContext = `
[QUICK START PROJECT]
Template: ${selectedTemplate.name}
Category: ${selectedTemplate.category}
Design Style: ${selectedTemplate.designStyle}
Default Sections: ${selectedTemplate.defaultSections.join(', ')}
Color Palette: Primary ${selectedTemplate.suggestedColors.primary}, Secondary ${selectedTemplate.suggestedColors.secondary}
Reference Sites: ${selectedTemplate.referencesSites.join(', ')}

User's Vision: ${projectDescription || `A ${selectedTemplate.name.toLowerCase()} website`}

[INSTRUCTIONS]
Build a complete, beautiful ${selectedTemplate.name} website following the design style and sections specified. 
Use the color palette as inspiration. Make it visually stunning and fully functional.
Start immediately with the HTML code.
      `.trim();

      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .insert({
          user_id: user.id,
          title: projectName || `My ${selectedTemplate.name}`,
          description: projectDescription,
          template_id: selectedTemplate.id,
          project_context: templateContext,
          chat_session_id: sessionData.id
        })
        .select()
        .single();

      if (projectError) throw projectError;

      // Update session with project reference
      await supabase
        .from('chat_sessions')
        .update({ project_id: projectData.id })
        .eq('id', sessionData.id);

      toast.success('Project created! Let\'s build something amazing! 🚀');
      onProjectCreated(projectData.id);
      navigate(`/chat/${projectData.id}`);
    } catch (error: any) {
      toast.error('Failed to create project', { description: error.message });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-hidden border-border/50 bg-card">
        {/* Header */}
        <div className="p-6 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Quick Start</h2>
              <p className="text-sm text-muted-foreground">
                {step === 'category' && 'Choose what you want to build'}
                {step === 'customize' && 'Customize your project'}
                {step === 'launch' && 'Ready to launch!'}
              </p>
            </div>
          </div>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
        </div>

        {/* Step Indicator */}
        <div className="px-6 py-4 border-b border-border/50 bg-muted/20">
          <div className="flex items-center gap-2">
            {['category', 'customize', 'launch'].map((s, i) => (
              <div key={s} className="flex items-center">
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors",
                  step === s 
                    ? "bg-primary text-primary-foreground" 
                    : ['category', 'customize', 'launch'].indexOf(step) > i
                      ? "bg-primary/20 text-primary"
                      : "bg-muted text-muted-foreground"
                )}>
                  {['category', 'customize', 'launch'].indexOf(step) > i ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    i + 1
                  )}
                </div>
                {i < 2 && (
                  <div className={cn(
                    "w-12 h-0.5 mx-2",
                    ['category', 'customize', 'launch'].indexOf(step) > i
                      ? "bg-primary"
                      : "bg-muted"
                  )} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <ScrollArea className="h-[50vh]">
          <div className="p-6">
            {/* Step 1: Category Selection */}
            {step === 'category' && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {CATEGORY_TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => handleSelectTemplate(template)}
                    className={cn(
                      "p-4 rounded-xl border text-left transition-all hover:border-primary hover:bg-primary/5",
                      "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                      selectedTemplate?.id === template.id 
                        ? "border-primary bg-primary/10" 
                        : "border-border"
                    )}
                  >
                    <div className="text-3xl mb-3">
                      {CATEGORY_ICONS[template.category] || '🌐'}
                    </div>
                    <h3 className="font-semibold mb-1">{template.name}</h3>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {template.description}
                    </p>
                  </button>
                ))}
              </div>
            )}

            {/* Step 2: Customize */}
            {step === 'customize' && selectedTemplate && (
              <div className="space-y-6 max-w-xl mx-auto">
                <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/30">
                  <div className="text-4xl">
                    {CATEGORY_ICONS[selectedTemplate.category] || '🌐'}
                  </div>
                  <div>
                    <h3 className="font-semibold">{selectedTemplate.name}</h3>
                    <p className="text-sm text-muted-foreground">{selectedTemplate.designStyle}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Project Name</label>
                    <Input
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      placeholder={`My ${selectedTemplate.name}`}
                      className="h-12"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Describe your vision <span className="text-muted-foreground">(optional)</span>
                    </label>
                    <Textarea
                      value={projectDescription}
                      onChange={(e) => setProjectDescription(e.target.value)}
                      placeholder="Tell us more about what you want to build. What's unique about your idea?"
                      className="min-h-[100px] resize-none"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block">Sections to include</label>
                    <div className="flex flex-wrap gap-2">
                      {selectedTemplate.defaultSections.map((section) => (
                        <Badge key={section} variant="secondary" className="capitalize">
                          {section.replace(/-/g, ' ')}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Launch */}
            {step === 'launch' && selectedTemplate && (
              <div className="text-center max-w-md mx-auto py-8">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center mx-auto mb-6">
                  <Rocket className="w-10 h-10 text-primary-foreground" />
                </div>
                <h3 className="text-2xl font-bold mb-2">Ready for Liftoff! 🚀</h3>
                <p className="text-muted-foreground mb-6">
                  Grok will immediately start building your {selectedTemplate.name} with:
                </p>
                <div className="space-y-2 text-left bg-muted/30 rounded-lg p-4 mb-6">
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-primary" />
                    <span>Professional {selectedTemplate.designStyle.toLowerCase()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-primary" />
                    <span>{selectedTemplate.defaultSections.length} pre-designed sections</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-primary" />
                    <span>Mobile-responsive design</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-primary" />
                    <span>SEO optimized structure</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="p-6 border-t border-border flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={handleBack}
            disabled={step === 'category'}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>

          {step === 'category' && (
            <p className="text-sm text-muted-foreground">
              Select a template to continue
            </p>
          )}

          {step === 'customize' && (
            <Button onClick={() => setStep('launch')} className="gap-2">
              Continue
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}

          {step === 'launch' && (
            <Button 
              onClick={handleLaunch} 
              disabled={isCreating}
              className="gap-2 bg-gradient-to-r from-primary to-secondary"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Launch Project
                </>
              )}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
