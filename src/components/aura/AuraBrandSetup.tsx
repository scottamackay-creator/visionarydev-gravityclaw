import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Palette, Upload, Globe, Loader2, Check, 
  ChevronRight, Sparkles, Wand2 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAura, ExtractedBrand } from '@/hooks/useAura';

interface AuraBrandSetupProps {
  projectId?: string;
  onBrandExtracted?: (brand: ExtractedBrand, profileId?: string) => void;
  onSkip?: () => void;
  className?: string;
}

export function AuraBrandSetup({
  projectId,
  onBrandExtracted,
  onSkip,
  className = '',
}: AuraBrandSetupProps) {
  const aura = useAura();
  const [step, setStep] = useState<'choose' | 'url' | 'manual' | 'complete'>('choose');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [extractedBrand, setExtractedBrand] = useState<ExtractedBrand | null>(null);
  const [savedProfileId, setSavedProfileId] = useState<string | null>(null);

  const handleExtractFromUrl = async () => {
    if (!websiteUrl.trim()) return;

    // Ensure URL has protocol
    let url = websiteUrl.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    const result = await aura.extractBrand({
      url,
      projectId,
      saveToBrandProfile: true,
    });

    if (result) {
      setExtractedBrand(result.brand);
      setSavedProfileId(result.savedProfileId || null);
      setStep('complete');
      onBrandExtracted?.(result.brand, result.savedProfileId);
    }
  };

  const handleSkip = () => {
    onSkip?.();
  };

  return (
    <Card className={`bg-gradient-to-br from-background to-muted/20 overflow-hidden ${className}`}>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg">
            <Palette className="h-6 w-6 text-white" />
          </div>
          <div>
            <CardTitle>Brand DNA Setup</CardTitle>
            <CardDescription>
              Let Aura learn your brand for consistent creative generation
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <AnimatePresence mode="wait">
          {/* Step 1: Choose Method */}
          {step === 'choose' && (
            <motion.div
              key="choose"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-3"
            >
              <button
                onClick={() => setStep('url')}
                className="w-full p-4 rounded-lg border-2 border-dashed hover:border-primary hover:bg-primary/5 transition-all text-left group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium">Extract from Website</h4>
                    <p className="text-sm text-muted-foreground">
                      Aura will analyze your website to learn colors, fonts, and style
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </button>

              <button
                onClick={() => setStep('manual')}
                className="w-full p-4 rounded-lg border-2 border-dashed hover:border-primary hover:bg-primary/5 transition-all text-left group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-purple-500/10 text-purple-500 group-hover:bg-purple-500 group-hover:text-white transition-colors">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium">Upload Brand Assets</h4>
                    <p className="text-sm text-muted-foreground">
                      Upload your logo or brand guidelines for analysis
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </button>

              <Button variant="ghost" className="w-full" onClick={handleSkip}>
                Skip for now
              </Button>
            </motion.div>
          )}

          {/* Step 2: URL Input */}
          {step === 'url' && (
            <motion.div
              key="url"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <label className="text-sm font-medium">Website URL</label>
                <Input
                  placeholder="https://yourwebsite.com"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  className="text-base"
                />
                <p className="text-xs text-muted-foreground">
                  We'll analyze the homepage to extract your brand DNA (5 credits)
                </p>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep('choose')} className="flex-1">
                  Back
                </Button>
                <Button 
                  onClick={handleExtractFromUrl}
                  disabled={!websiteUrl.trim() || aura.isExtractingBrand}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  {aura.isExtractingBrand ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Wand2 className="mr-2 h-4 w-4" />
                      Extract Brand
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 2b: Manual Upload (simplified) */}
          {step === 'manual' && (
            <motion.div
              key="manual"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="p-8 border-2 border-dashed rounded-lg text-center hover:border-primary/50 transition-colors cursor-pointer">
                <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="font-medium">Drop your logo or brand assets</p>
                <p className="text-sm text-muted-foreground">
                  PNG, JPG, SVG or PDF (max 10MB)
                </p>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep('choose')} className="flex-1">
                  Back
                </Button>
                <Button disabled className="flex-1">
                  Coming Soon
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Complete */}
          {step === 'complete' && extractedBrand && (
            <motion.div
              key="complete"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
            >
              <div className="text-center py-4">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', delay: 0.2 }}
                  className="inline-flex p-3 rounded-full bg-green-500/10 text-green-500 mb-3"
                >
                  <Check className="h-6 w-6" />
                </motion.div>
                <h3 className="font-semibold text-lg">Brand DNA Extracted!</h3>
                <p className="text-sm text-muted-foreground">
                  Aura now understands your brand style
                </p>
              </div>

              {/* Color Preview */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Color Palette</label>
                <div className="flex gap-2">
                  {Object.entries(extractedBrand.colors).map(([name, color]) => (
                    <div
                      key={name}
                      className="flex-1 h-12 rounded-lg shadow-inner relative group"
                      style={{ backgroundColor: color }}
                    >
                      <div className="absolute inset-x-0 bottom-0 p-1 bg-black/50 text-white text-[10px] text-center opacity-0 group-hover:opacity-100 transition-opacity rounded-b-lg">
                        {name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Typography Preview */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Typography</label>
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="font-bold" style={{ fontFamily: extractedBrand.typography.headingFont }}>
                    {extractedBrand.typography.headingFont} (Headings)
                  </p>
                  <p className="text-sm text-muted-foreground" style={{ fontFamily: extractedBrand.typography.bodyFont }}>
                    {extractedBrand.typography.bodyFont} (Body)
                  </p>
                </div>
              </div>

              {/* Voice Tone */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Brand Voice</label>
                <div className="flex flex-wrap gap-2">
                  {extractedBrand.voiceTone.map((tone) => (
                    <span
                      key={tone}
                      className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-sm capitalize"
                    >
                      {tone}
                    </span>
                  ))}
                </div>
              </div>

              <Button 
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                onClick={() => onBrandExtracted?.(extractedBrand, savedProfileId || undefined)}
              >
                <Sparkles className="mr-2 h-4 w-4" />
                Start Creating with Aura
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Display */}
        {aura.error && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm"
          >
            {aura.error}
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}

export default AuraBrandSetup;
