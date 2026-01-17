import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  Crown, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2,
  Brain,
  Star,
  Zap,
  Gift
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import confetti from "canvas-confetti";

interface GraduationCeremonyProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent: {
    id: string;
    name: string;
    generation: number;
    knowledgeCount: number;
    accuracy: number;
    testsCompleted: number;
    specializations: string[];
  };
  onComplete?: () => void;
}

export function GraduationCeremony({ 
  open, 
  onOpenChange, 
  agent,
  onComplete 
}: GraduationCeremonyProps) {
  const [step, setStep] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [successorCreated, setSuccessorCreated] = useState(false);

  const steps = [
    { 
      title: "Graduation Ceremony", 
      description: "Promoting agent to Moderator status",
      icon: Crown
    },
    { 
      title: "Knowledge Snapshot", 
      description: "Capturing accumulated knowledge",
      icon: Brain
    },
    { 
      title: "Knowledge Transfer", 
      description: "Preparing knowledge for successor",
      icon: Sparkles
    },
    { 
      title: "Successor Creation", 
      description: "Spawning new testing agent",
      icon: Star
    },
    { 
      title: "Ceremony Complete", 
      description: "Moderator activated!",
      icon: CheckCircle2
    },
  ];

  const startCeremony = async () => {
    setIsProcessing(true);
    
    try {
      // Step 1: Initiate graduation
      setStep(1);
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Step 2: Create knowledge snapshot
      setStep(2);
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Step 3: Transfer knowledge
      setStep(3);
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Step 4: Create successor
      setStep(4);
      const { data, error } = await supabase.functions.invoke('synthetic-evolution', {
        body: {
          action: 'graduate_to_moderator',
          agent_id: agent.id
        }
      });
      
      if (error) throw error;
      
      setSuccessorCreated(true);
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Step 5: Complete
      setStep(5);
      
      // Trigger confetti!
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
      
      toast.success(`${agent.name} is now a Moderator!`);
      onComplete?.();
      
    } catch (error) {
      console.error('Graduation error:', error);
      toast.error('Graduation ceremony failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setStep(0);
    setSuccessorCreated(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-purple-500" />
            Moderator Graduation
          </DialogTitle>
          <DialogDescription>
            {step === 0 
              ? `Promote ${agent.name} to Moderator status`
              : steps[step - 1]?.description
            }
          </DialogDescription>
        </DialogHeader>

        <div className="py-6">
          {step === 0 ? (
            // Pre-ceremony: Show agent stats
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-gradient-to-br from-purple-500/10 to-primary/10 border">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 rounded-full bg-purple-500/20">
                    <Star className="h-6 w-6 text-purple-500" />
                  </div>
                  <div>
                    <div className="font-semibold">{agent.name}</div>
                    <div className="text-sm text-muted-foreground">
                      Generation {agent.generation} • Expert Tester
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-muted-foreground">Tests Completed</div>
                    <div className="text-2xl font-bold">{agent.testsCompleted}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Accuracy</div>
                    <div className="text-2xl font-bold text-green-500">{agent.accuracy}%</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Knowledge Patterns</div>
                    <div className="text-2xl font-bold">{agent.knowledgeCount}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Specializations</div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {agent.specializations.slice(0, 3).map(spec => (
                        <Badge key={spec} variant="secondary" className="text-xs">
                          {spec}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg border bg-muted/30">
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <Gift className="h-4 w-4" />
                  What happens during graduation:
                </h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Agent is promoted to Moderator role</li>
                  <li>• All knowledge is captured and validated</li>
                  <li>• A successor agent inherits the knowledge</li>
                  <li>• New agent gets fresh evolution goals</li>
                </ul>
              </div>
            </div>
          ) : (
            // During ceremony: Show progress
            <div className="space-y-6">
              {/* Progress Steps */}
              <div className="space-y-3">
                {steps.map((s, index) => {
                  const StepIcon = s.icon;
                  const isComplete = step > index + 1;
                  const isCurrent = step === index + 1;
                  
                  return (
                    <div 
                      key={index}
                      className={`
                        flex items-center gap-3 p-3 rounded-lg transition-all
                        ${isCurrent ? 'bg-primary/10 border border-primary' : ''}
                        ${isComplete ? 'opacity-60' : ''}
                      `}
                    >
                      <div className={`
                        p-2 rounded-full transition-all
                        ${isComplete ? 'bg-green-500/20' : ''}
                        ${isCurrent ? 'bg-primary/20 animate-pulse' : 'bg-muted'}
                      `}>
                        {isComplete ? (
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                        ) : (
                          <StepIcon className={`h-4 w-4 ${isCurrent ? 'text-primary' : 'text-muted-foreground'}`} />
                        )}
                      </div>
                      <div>
                        <div className={`font-medium ${isCurrent ? 'text-primary' : ''}`}>
                          {s.title}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {s.description}
                        </div>
                      </div>
                      {isCurrent && (
                        <Zap className="h-4 w-4 text-primary animate-bounce ml-auto" />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Overall Progress */}
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Graduation Progress</span>
                  <span>{Math.round((step / steps.length) * 100)}%</span>
                </div>
                <Progress value={(step / steps.length) * 100} />
              </div>

              {/* Completion message */}
              {step === 5 && (
                <div className="p-4 rounded-lg bg-gradient-to-r from-purple-500/20 to-primary/20 border text-center">
                  <Crown className="h-12 w-12 mx-auto text-purple-500 mb-2" />
                  <h3 className="font-bold text-lg">Graduation Complete!</h3>
                  <p className="text-sm text-muted-foreground">
                    {agent.name} is now a Moderator. A new tester has inherited their knowledge.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          {step === 0 ? (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={startCeremony} disabled={isProcessing}>
                <Crown className="mr-2 h-4 w-4" />
                Begin Graduation
              </Button>
            </>
          ) : step === 5 ? (
            <Button onClick={handleClose}>
              Close
            </Button>
          ) : (
            <Button disabled>
              Processing...
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
