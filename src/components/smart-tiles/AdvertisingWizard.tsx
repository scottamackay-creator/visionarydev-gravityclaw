import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Megaphone, Layout, Users, BarChart3, ChevronRight, AlertTriangle, Check, Shield } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useMadison } from "@/hooks/useMadison";
import { useAuth } from "@/contexts/AuthContext";

interface AdvertisingWizardProps {
  projectId: string;
  onComplete?: (strategy: any) => void;
  onDismiss?: () => void;
}

const businessTypes = [
  { id: 'saas', label: 'SaaS / Software', icon: Layout },
  { id: 'ecommerce', label: 'E-commerce', icon: BarChart3 },
  { id: 'content', label: 'Content / Blog', icon: Megaphone },
  { id: 'service', label: 'Service Business', icon: Users },
];

const audiences = [
  { id: 'professionals', label: 'Professionals', description: 'Business users, executives' },
  { id: 'consumers', label: 'General Consumers', description: 'Everyday users' },
  { id: 'creators', label: 'Creators', description: 'Artists, influencers, makers' },
  { id: 'developers', label: 'Developers', description: 'Technical audience' },
];

export function AdvertisingWizard({ projectId, onComplete, onDismiss }: AdvertisingWizardProps) {
  const [step, setStep] = useState(1);
  const [businessType, setBusinessType] = useState<string>('');
  const [audience, setAudience] = useState<string>('');
  const [strategy, setStrategy] = useState<any>(null);
  
  const { user } = useAuth();
  const { loading, suggestAdStrategy, createAdPlacement } = useMadison();

  const handleBusinessTypeSelect = (type: string) => {
    setBusinessType(type);
    setStep(2);
  };

  const handleAudienceSelect = async (aud: string) => {
    setAudience(aud);
    
    // Get Madison's strategy suggestions
    const result = await suggestAdStrategy(businessType, aud);
    if (result) {
      setStrategy(result);
    }
    setStep(3);
  };

  const handleCreatePlacement = async (placement: { type: string; position: string }) => {
    if (!user) return;
    
    const result = await createAdPlacement(projectId, user.id, {
      placementType: placement.type,
      position: placement.position,
    });
    
    if (result) {
      onComplete?.(strategy);
    }
  };

  const getUxScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-red-500';
  };

  return (
    <Card className="border-2 border-orange-500/30 bg-gradient-to-br from-orange-500/5 to-rose-500/5">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-rose-500 flex items-center justify-center">
            <Megaphone className="w-5 h-5 text-white" />
          </div>
          <div>
            <CardTitle className="text-lg">Madison's Ad Wizard</CardTitle>
            <CardDescription>User-friendly advertising setup</CardDescription>
          </div>
        </div>
        
        {/* Progress indicator */}
        <div className="flex gap-2 mt-4">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors ${
                s <= step ? 'bg-orange-500' : 'bg-muted'
              }`}
            />
          ))}
        </div>
      </CardHeader>
      
      <CardContent>
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <p className="text-sm text-muted-foreground">
                "Let's find ads that enhance your site, not annoy users!" - Madison
              </p>
              
              <div className="grid grid-cols-2 gap-3">
                {businessTypes.map((type) => (
                  <button
                    key={type.id}
                    onClick={() => handleBusinessTypeSelect(type.id)}
                    className={`p-4 rounded-lg border-2 transition-all text-left hover:border-orange-500/50 hover:bg-orange-500/5 ${
                      businessType === type.id 
                        ? 'border-orange-500 bg-orange-500/10' 
                        : 'border-border'
                    }`}
                  >
                    <type.icon className="w-5 h-5 mb-2 text-orange-500" />
                    <div className="font-medium text-sm">{type.label}</div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <p className="text-sm text-muted-foreground">
                "Who visits your site? This helps me choose the right ad style." - Madison
              </p>
              
              <div className="space-y-2">
                {audiences.map((aud) => (
                  <button
                    key={aud.id}
                    onClick={() => handleAudienceSelect(aud.id)}
                    className="w-full p-3 rounded-lg border-2 transition-all text-left hover:border-orange-500/50 hover:bg-orange-500/5 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-medium text-sm">{aud.label}</div>
                      <div className="text-xs text-muted-foreground">{aud.description}</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </button>
                ))}
              </div>
              
              <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                ← Back
              </Button>
            </motion.div>
          )}

          {step === 3 && strategy && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-2 p-2 rounded-lg bg-green-500/10 border border-green-500/30">
                <Shield className="w-4 h-4 text-green-500" />
                <span className="text-xs text-green-600 dark:text-green-400">
                  All recommendations are UX-safe
                </span>
              </div>
              
              <div className="space-y-3">
                <div className="text-sm font-medium">Recommended Placements</div>
                
                {strategy.recommendedPlacements?.map((placement: any, i: number) => (
                  <div 
                    key={i}
                    className="p-3 rounded-lg border hover:border-orange-500/50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="font-medium text-sm capitalize">
                          {placement.type} - {placement.position}
                        </div>
                        <div className="text-xs text-muted-foreground">{placement.reason}</div>
                      </div>
                      <Badge variant="outline" className="text-green-500 border-green-500/30">
                        Low Impact
                      </Badge>
                    </div>
                    
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="w-full mt-2"
                      onClick={() => handleCreatePlacement(placement)}
                      disabled={loading}
                    >
                      <Check className="w-3 h-3 mr-1" />
                      Add This Placement
                    </Button>
                  </div>
                ))}
              </div>
              
              {strategy.avoidPlacements?.length > 0 && (
                <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                  <div className="flex items-center gap-2 text-sm font-medium text-yellow-600 dark:text-yellow-400 mb-1">
                    <AlertTriangle className="w-4 h-4" />
                    Placements to Avoid
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {strategy.avoidPlacements.join(', ')}
                  </div>
                </div>
              )}
              
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
                  ← Back
                </Button>
                <Button 
                  variant="outline"
                  className="flex-1"
                  onClick={() => onComplete?.(strategy)}
                >
                  Skip for Now
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {onDismiss && (
          <button 
            onClick={onDismiss}
            className="text-xs text-muted-foreground hover:text-foreground mt-4 block"
          >
            Maybe later
          </button>
        )}
      </CardContent>
    </Card>
  );
}
