import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, 
  Rocket, 
  Zap, 
  Brain, 
  Palette, 
  MessageSquare,
  Code,
  ChevronRight,
  ChevronLeft,
  Check,
  Trophy
} from "lucide-react";
import confetti from "canvas-confetti";
import { supabase } from "@/integrations/supabase/client";

interface OnboardingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: (skillMode: string) => void;
}

const STEPS = [
  {
    id: "welcome",
    title: "Welcome to VisionaryDev!",
    description: "Your AI-powered website builder that brings ideas to life",
    icon: Sparkles,
    color: "from-primary to-secondary",
  },
  {
    id: "skill",
    title: "Choose Your Mode",
    description: "We'll adapt the experience to match your expertise",
    icon: Brain,
    color: "from-purple-500 to-pink-500",
  },
  {
    id: "features",
    title: "Discover Key Features",
    description: "Everything you need to build amazing websites",
    icon: Zap,
    color: "from-amber-500 to-orange-500",
  },
  {
    id: "complete",
    title: "You're All Set!",
    description: "Let's build something amazing together",
    icon: Trophy,
    color: "from-green-500 to-emerald-500",
  },
];

const SKILL_MODES = [
  {
    id: "beginner",
    label: "Beginner",
    description: "New to web development? We'll guide you step by step",
    icon: Rocket,
    color: "border-green-500/50 bg-green-500/10 hover:bg-green-500/20",
  },
  {
    id: "pro",
    label: "Pro Builder",
    description: "Experienced developer looking for efficiency",
    icon: Code,
    color: "border-blue-500/50 bg-blue-500/10 hover:bg-blue-500/20",
  },
  {
    id: "mad_scientist",
    label: "Mad Scientist",
    description: "Push the boundaries with experimental features",
    icon: Brain,
    color: "border-purple-500/50 bg-purple-500/10 hover:bg-purple-500/20",
  },
];

const FEATURES = [
  { icon: MessageSquare, label: "AI Chat", description: "Describe what you want, get instant results" },
  { icon: Palette, label: "Theme Editor", description: "Customize colors, fonts, and styles" },
  { icon: Code, label: "Live Preview", description: "See changes in real-time as you build" },
  { icon: Zap, label: "Instant Publish", description: "Go live with one click" },
];

export function OnboardingModal({ open, onOpenChange, onComplete }: OnboardingModalProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);

  const step = STEPS[currentStep];
  const progress = ((currentStep + 1) / STEPS.length) * 100;

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleComplete = async () => {
    if (!selectedSkill) return;
    
    setIsCompleting(true);
    
    // Trigger confetti
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });

    // Update profile
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from("profiles")
        .update({ 
          skill_level: selectedSkill,
          xp_points: 50 // Welcome bonus
        })
        .eq("user_id", user.id);
    }

    setTimeout(() => {
      onComplete(selectedSkill);
      onOpenChange(false);
    }, 1500);
  };

  const canProceed = currentStep !== 1 || selectedSkill;

  // Handle skip with default skill level
  const handleSkip = async () => {
    const defaultSkill = "beginner";
    setSelectedSkill(defaultSkill);
    
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from("profiles")
        .update({ skill_level: defaultSkill })
        .eq("user_id", user.id);
    }
    
    onComplete(defaultSkill);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden border-border/50 bg-card [&>button]:hidden">
        {/* Progress Bar */}
        <div className="h-1 bg-muted">
          <div 
            className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={step.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {/* Step Header */}
              <div className="text-center mb-6">
                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br ${step.color} mb-4`}>
                  <step.icon className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-foreground">{step.title}</h2>
                <p className="text-muted-foreground mt-1">{step.description}</p>
              </div>

              {/* Step Content */}
              {step.id === "welcome" && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-gradient-to-br from-primary/10 to-secondary/10 p-4 border border-primary/20">
                    <p className="text-center text-sm text-foreground">
                      Build professional websites in minutes using AI. Just describe your vision and watch it come to life.
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1"><Check className="w-4 h-4 text-green-500" /> No coding required</span>
                    <span className="flex items-center gap-1"><Check className="w-4 h-4 text-green-500" /> AI-powered</span>
                  </div>
                </div>
              )}

              {step.id === "skill" && (
                <div className="space-y-3">
                  {SKILL_MODES.map((mode) => (
                    <button
                      key={mode.id}
                      onClick={() => setSelectedSkill(mode.id)}
                      className={`w-full p-4 rounded-xl border-2 transition-all text-left ${mode.color} ${
                        selectedSkill === mode.id ? "ring-2 ring-primary scale-[1.02]" : ""
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <mode.icon className="w-5 h-5" />
                        <div>
                          <p className="font-medium text-foreground">{mode.label}</p>
                          <p className="text-xs text-muted-foreground">{mode.description}</p>
                        </div>
                        {selectedSkill === mode.id && (
                          <Check className="w-5 h-5 ml-auto text-primary" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {step.id === "features" && (
                <div className="grid grid-cols-2 gap-3">
                  {FEATURES.map((feature, i) => (
                    <motion.div
                      key={feature.label}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="p-3 rounded-lg bg-muted/50 border border-border/50"
                    >
                      <feature.icon className="w-5 h-5 text-primary mb-2" />
                      <p className="font-medium text-sm text-foreground">{feature.label}</p>
                      <p className="text-xs text-muted-foreground">{feature.description}</p>
                    </motion.div>
                  ))}
                </div>
              )}

              {step.id === "complete" && (
                <div className="text-center space-y-4">
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 text-green-600 border border-green-500/20">
                    <Trophy className="w-4 h-4" />
                    <span className="text-sm font-medium">+50 XP Welcome Bonus!</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    You're ready to start building. Click below to create your first project!
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-border/50">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={handlePrev}
                disabled={currentStep === 0}
                className="gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </Button>
              {currentStep === 0 && (
                <Button
                  variant="link"
                  onClick={handleSkip}
                  className="text-xs text-muted-foreground"
                >
                  Skip for now
                </Button>
              )}
            </div>

            <div className="flex gap-1">
              {STEPS.map((_, i) => (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    i === currentStep ? "bg-primary" : "bg-muted"
                  }`}
                />
              ))}
            </div>

            {currentStep < STEPS.length - 1 ? (
              <Button
                onClick={handleNext}
                disabled={!canProceed}
                className="gap-1"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                onClick={handleComplete}
                disabled={isCompleting || !selectedSkill}
                className="gap-1 bg-gradient-to-r from-green-500 to-emerald-500"
              >
                {isCompleting ? "Starting..." : "Let's Go!"}
                <Rocket className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
