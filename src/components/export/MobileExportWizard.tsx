import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Smartphone,
  Apple,
  Chrome,
  Download,
  Check,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Package,
  Settings,
  Image,
  Bell,
  MapPin,
  Camera,
  Share,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type ExportTarget = 'pwa' | 'ios' | 'android' | 'both';
type ExportStep = 'target' | 'config' | 'icons' | 'features' | 'build' | 'complete';

interface AppConfig {
  appId: string;
  appName: string;
  description: string;
  version: string;
  iconUrl: string;
  splashUrl: string;
  themeColor: string;
  features: string[];
}

interface MobileExportWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectName: string;
  onExport: (config: AppConfig, target: ExportTarget) => Promise<void>;
}

const NATIVE_FEATURES = [
  { id: 'camera', label: 'Camera', icon: Camera, description: 'Access device camera for photos' },
  { id: 'geolocation', label: 'Location', icon: MapPin, description: 'Get user location' },
  { id: 'push', label: 'Push Notifications', icon: Bell, description: 'Send push notifications' },
  { id: 'share', label: 'Native Share', icon: Share, description: 'Use native share dialog' },
];

export function MobileExportWizard({
  open,
  onOpenChange,
  projectName,
  onExport,
}: MobileExportWizardProps) {
  const [step, setStep] = useState<ExportStep>('target');
  const [target, setTarget] = useState<ExportTarget>('pwa');
  const [isBuilding, setIsBuilding] = useState(false);
  const [buildProgress, setBuildProgress] = useState(0);
  const [config, setConfig] = useState<AppConfig>({
    appId: `com.visionarydev.${projectName.toLowerCase().replace(/\s+/g, '')}`,
    appName: projectName,
    description: `${projectName} - Built with VisionaryDev`,
    version: '1.0.0',
    iconUrl: '',
    splashUrl: '',
    themeColor: '#00d4d4',
    features: [],
  });

  const steps: { key: ExportStep; label: string }[] = [
    { key: 'target', label: 'Platform' },
    { key: 'config', label: 'App Info' },
    { key: 'icons', label: 'Icons' },
    { key: 'features', label: 'Features' },
    { key: 'build', label: 'Build' },
    { key: 'complete', label: 'Done' },
  ];

  const currentStepIndex = steps.findIndex(s => s.key === step);

  const handleNext = () => {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < steps.length) {
      setStep(steps[nextIndex].key);
    }
  };

  const handleBack = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setStep(steps[prevIndex].key);
    }
  };

  const handleBuild = async () => {
    setIsBuilding(true);
    setBuildProgress(0);

    // Simulate build progress
    const interval = setInterval(() => {
      setBuildProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + Math.random() * 15;
      });
    }, 500);

    try {
      await onExport(config, target);
      clearInterval(interval);
      setBuildProgress(100);
      setStep('complete');
    } catch (error) {
      clearInterval(interval);
      console.error('Build failed:', error);
    } finally {
      setIsBuilding(false);
    }
  };

  const toggleFeature = (featureId: string) => {
    setConfig(prev => ({
      ...prev,
      features: prev.features.includes(featureId)
        ? prev.features.filter(f => f !== featureId)
        : [...prev.features, featureId],
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Export to Mobile</DialogTitle>
          <DialogDescription>
            Create a native mobile app or installable PWA from your project
          </DialogDescription>
        </DialogHeader>

        {/* Progress Steps */}
        <div className="flex items-center justify-between mb-6">
          {steps.map((s, i) => (
            <div key={s.key} className="flex items-center">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors",
                  i <= currentStepIndex
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {i < currentStepIndex ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              {i < steps.length - 1 && (
                <div
                  className={cn(
                    "w-12 h-0.5 mx-2",
                    i < currentStepIndex ? "bg-primary" : "bg-muted"
                  )}
                />
              )}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {/* Step: Target Platform */}
            {step === 'target' && (
              <div className="space-y-4">
                <h3 className="font-medium">Choose Export Target</h3>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { id: 'pwa' as const, label: 'Progressive Web App', icon: Chrome, desc: 'Installable from browser' },
                    { id: 'ios' as const, label: 'iOS App', icon: Apple, desc: 'For App Store' },
                    { id: 'android' as const, label: 'Android App', icon: Smartphone, desc: 'For Play Store' },
                    { id: 'both' as const, label: 'Both Platforms', icon: Package, desc: 'iOS + Android' },
                  ].map(option => (
                    <Card
                      key={option.id}
                      className={cn(
                        "cursor-pointer transition-all hover:border-primary",
                        target === option.id && "border-primary bg-primary/5"
                      )}
                      onClick={() => setTarget(option.id)}
                    >
                      <CardContent className="pt-4 flex items-start gap-3">
                        <div className={cn(
                          "p-2 rounded-lg",
                          target === option.id ? "bg-primary text-primary-foreground" : "bg-muted"
                        )}>
                          <option.icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{option.label}</p>
                          <p className="text-xs text-muted-foreground">{option.desc}</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Step: App Configuration */}
            {step === 'config' && (
              <div className="space-y-4">
                <h3 className="font-medium">App Information</h3>
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <Label>App ID</Label>
                    <Input
                      value={config.appId}
                      onChange={(e) => setConfig(prev => ({ ...prev, appId: e.target.value }))}
                      placeholder="com.example.myapp"
                    />
                    <p className="text-xs text-muted-foreground">
                      Unique identifier for your app (reverse domain format)
                    </p>
                  </div>
                  <div className="grid gap-2">
                    <Label>App Name</Label>
                    <Input
                      value={config.appName}
                      onChange={(e) => setConfig(prev => ({ ...prev, appName: e.target.value }))}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Description</Label>
                    <Input
                      value={config.description}
                      onChange={(e) => setConfig(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label>Version</Label>
                      <Input
                        value={config.version}
                        onChange={(e) => setConfig(prev => ({ ...prev, version: e.target.value }))}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label>Theme Color</Label>
                      <div className="flex gap-2">
                        <Input
                          type="color"
                          value={config.themeColor}
                          onChange={(e) => setConfig(prev => ({ ...prev, themeColor: e.target.value }))}
                          className="w-12 h-9 p-1 cursor-pointer"
                        />
                        <Input
                          value={config.themeColor}
                          onChange={(e) => setConfig(prev => ({ ...prev, themeColor: e.target.value }))}
                          className="flex-1"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step: Icons */}
            {step === 'icons' && (
              <div className="space-y-4">
                <h3 className="font-medium">App Icons</h3>
                <div className="grid grid-cols-2 gap-4">
                  <Card className="p-4">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-24 h-24 rounded-2xl bg-muted flex items-center justify-center">
                        {config.iconUrl ? (
                          <img src={config.iconUrl} alt="App Icon" className="w-full h-full rounded-2xl object-cover" />
                        ) : (
                          <Image className="w-8 h-8 text-muted-foreground" />
                        )}
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-medium">App Icon</p>
                        <p className="text-xs text-muted-foreground">1024x1024 recommended</p>
                      </div>
                      <Button variant="outline" size="sm" className="w-full">
                        <Image className="w-4 h-4 mr-2" />
                        Upload Icon
                      </Button>
                    </div>
                  </Card>
                  <Card className="p-4">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-24 h-24 rounded-xl bg-muted flex items-center justify-center">
                        {config.splashUrl ? (
                          <img src={config.splashUrl} alt="Splash" className="w-full h-full rounded-xl object-cover" />
                        ) : (
                          <Image className="w-8 h-8 text-muted-foreground" />
                        )}
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-medium">Splash Screen</p>
                        <p className="text-xs text-muted-foreground">2732x2732 recommended</p>
                      </div>
                      <Button variant="outline" size="sm" className="w-full">
                        <Image className="w-4 h-4 mr-2" />
                        Upload Splash
                      </Button>
                    </div>
                  </Card>
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Icons will be auto-generated in required sizes if not provided
                </p>
              </div>
            )}

            {/* Step: Native Features */}
            {step === 'features' && (
              <div className="space-y-4">
                <h3 className="font-medium">Native Features</h3>
                <p className="text-sm text-muted-foreground">
                  Select which native device features your app needs
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {NATIVE_FEATURES.map(feature => (
                    <Card
                      key={feature.id}
                      className={cn(
                        "cursor-pointer transition-all hover:border-primary",
                        config.features.includes(feature.id) && "border-primary bg-primary/5"
                      )}
                      onClick={() => toggleFeature(feature.id)}
                    >
                      <CardContent className="pt-3 pb-3 flex items-center gap-3">
                        <div className={cn(
                          "p-2 rounded-lg",
                          config.features.includes(feature.id)
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted"
                        )}>
                          <feature.icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">{feature.label}</p>
                          <p className="text-xs text-muted-foreground">{feature.description}</p>
                        </div>
                        {config.features.includes(feature.id) && (
                          <Check className="w-4 h-4 text-primary" />
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Step: Build */}
            {step === 'build' && (
              <div className="space-y-6 text-center py-6">
                {isBuilding ? (
                  <>
                    <Loader2 className="w-12 h-12 mx-auto text-primary animate-spin" />
                    <div>
                      <p className="font-medium">Building your app...</p>
                      <p className="text-sm text-muted-foreground">This may take a few minutes</p>
                    </div>
                    <Progress value={buildProgress} className="w-full max-w-xs mx-auto" />
                  </>
                ) : (
                  <>
                    <Package className="w-12 h-12 mx-auto text-primary" />
                    <div>
                      <p className="font-medium">Ready to Build</p>
                      <p className="text-sm text-muted-foreground">
                        Your {target === 'pwa' ? 'PWA' : target === 'both' ? 'iOS & Android apps' : `${target} app`} will be generated
                      </p>
                    </div>
                    <Button onClick={handleBuild} size="lg" className="gap-2">
                      <Download className="w-4 h-4" />
                      Start Build
                    </Button>
                  </>
                )}
              </div>
            )}

            {/* Step: Complete */}
            {step === 'complete' && (
              <div className="space-y-6 text-center py-6">
                <div className="w-16 h-16 mx-auto rounded-full bg-green-500/10 flex items-center justify-center">
                  <Check className="w-8 h-8 text-green-500" />
                </div>
                <div>
                  <p className="font-medium text-lg">Build Complete!</p>
                  <p className="text-sm text-muted-foreground">
                    Your app has been generated successfully
                  </p>
                </div>
                <div className="flex flex-col gap-2 max-w-xs mx-auto">
                  <Button className="gap-2">
                    <Download className="w-4 h-4" />
                    Download Project
                  </Button>
                  {target !== 'pwa' && (
                    <Button variant="outline" className="gap-2">
                      <ExternalLink className="w-4 h-4" />
                      View Setup Instructions
                    </Button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation Buttons */}
        {step !== 'complete' && (
          <div className="flex justify-between mt-6">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={step === 'target' || isBuilding}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            {step !== 'build' && (
              <Button onClick={handleNext}>
                Next
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
