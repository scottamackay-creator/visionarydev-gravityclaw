import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { DollarSign, CreditCard, Store, TrendingUp, ChevronRight, Sparkles, Check } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useSterling } from "@/hooks/useSterling";
import { useAuth } from "@/contexts/AuthContext";

interface RevenueWizardProps {
  projectId: string;
  onComplete?: (profile: any) => void;
  onDismiss?: () => void;
}

const businessModels = [
  { id: 'subscription', label: 'Subscription', description: 'Recurring payments', icon: TrendingUp },
  { id: 'one-time', label: 'One-Time', description: 'Single purchases', icon: CreditCard },
  { id: 'freemium', label: 'Freemium', description: 'Free + paid tiers', icon: Sparkles },
  { id: 'marketplace', label: 'Marketplace', description: 'Multi-vendor store', icon: Store },
];

const targetMarkets = [
  { id: 'b2c', label: 'B2C', description: 'Sell to consumers' },
  { id: 'b2b', label: 'B2B', description: 'Sell to businesses' },
  { id: 'both', label: 'Both', description: 'Mixed audience' },
];

export function RevenueWizard({ projectId, onComplete, onDismiss }: RevenueWizardProps) {
  const [step, setStep] = useState(1);
  const [businessModel, setBusinessModel] = useState<string>('');
  const [targetMarket, setTargetMarket] = useState<string>('');
  const [pricingSuggestions, setPricingSuggestions] = useState<any>(null);
  
  const { user } = useAuth();
  const { loading, suggestPricing, createMonetizationProfile } = useSterling();

  const handleBusinessModelSelect = async (model: string) => {
    setBusinessModel(model);
    setStep(2);
  };

  const handleTargetMarketSelect = async (market: string) => {
    setTargetMarket(market);
    
    // Get Sterling's pricing suggestions
    const suggestions = await suggestPricing(businessModel, market);
    if (suggestions) {
      setPricingSuggestions(suggestions);
    }
    setStep(3);
  };

  const handleComplete = async () => {
    if (!user) return;
    
    const profile = await createMonetizationProfile(projectId, user.id, {
      businessModel,
      targetMarket,
      pricingStrategy: 'value-based',
    });
    
    if (profile) {
      onComplete?.(profile);
    }
  };

  return (
    <Card className="border-2 border-yellow-500/30 bg-gradient-to-br from-yellow-500/5 to-amber-500/5">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-white" />
          </div>
          <div>
            <CardTitle className="text-lg">Sterling's Revenue Wizard</CardTitle>
            <CardDescription>Let's set up your monetization strategy</CardDescription>
          </div>
        </div>
        
        {/* Progress indicator */}
        <div className="flex gap-2 mt-4">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors ${
                s <= step ? 'bg-yellow-500' : 'bg-muted'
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
                "First, let's understand how you want to make money." - Sterling
              </p>
              
              <div className="grid grid-cols-2 gap-3">
                {businessModels.map((model) => (
                  <button
                    key={model.id}
                    onClick={() => handleBusinessModelSelect(model.id)}
                    className={`p-4 rounded-lg border-2 transition-all text-left hover:border-yellow-500/50 hover:bg-yellow-500/5 ${
                      businessModel === model.id 
                        ? 'border-yellow-500 bg-yellow-500/10' 
                        : 'border-border'
                    }`}
                  >
                    <model.icon className="w-5 h-5 mb-2 text-yellow-500" />
                    <div className="font-medium text-sm">{model.label}</div>
                    <div className="text-xs text-muted-foreground">{model.description}</div>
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
                "Great choice! Now, who's your target customer?" - Sterling
              </p>
              
              <RadioGroup value={targetMarket} onValueChange={handleTargetMarketSelect}>
                {targetMarkets.map((market) => (
                  <div
                    key={market.id}
                    className="flex items-center space-x-3 p-3 rounded-lg border hover:border-yellow-500/50 hover:bg-yellow-500/5 cursor-pointer"
                    onClick={() => handleTargetMarketSelect(market.id)}
                  >
                    <RadioGroupItem value={market.id} id={market.id} />
                    <Label htmlFor={market.id} className="flex-1 cursor-pointer">
                      <div className="font-medium">{market.label}</div>
                      <div className="text-xs text-muted-foreground">{market.description}</div>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              
              <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                ← Back
              </Button>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <p className="text-sm text-muted-foreground">
                "Here's my recommendation based on your choices!" - Sterling
              </p>
              
              {pricingSuggestions && (
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                    <div className="text-sm font-medium mb-2">Recommended Strategy</div>
                    {pricingSuggestions.strategies
                      .filter((s: any) => s.recommended)
                      .map((strategy: any, i: number) => (
                        <div key={i} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-yellow-500 mt-0.5" />
                          <div>
                            <div className="font-medium text-sm">{strategy.name}</div>
                            <div className="text-xs text-muted-foreground">{strategy.description}</div>
                          </div>
                        </div>
                      ))}
                  </div>
                  
                  {pricingSuggestions.psychologyTips?.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-sm font-medium">Pro Tips:</div>
                      {pricingSuggestions.psychologyTips.slice(0, 2).map((tip: string, i: number) => (
                        <div key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                          <Sparkles className="w-3 h-3 text-yellow-500 mt-0.5 shrink-0" />
                          {tip}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
                  ← Back
                </Button>
                <Button 
                  className="flex-1 bg-gradient-to-r from-yellow-500 to-amber-500 text-white"
                  onClick={handleComplete}
                  disabled={loading}
                >
                  {loading ? "Setting up..." : "Let's Start Earning"}
                  <ChevronRight className="w-4 h-4 ml-1" />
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
