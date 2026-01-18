import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Megaphone, Target, Eye, BarChart3, 
  ArrowLeft, Layout, Users, Sparkles,
  MousePointer, Layers, TrendingUp, Zap
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function AdStudio() {
  const [activeTab, setActiveTab] = useState('placement');

  const placementTypes = [
    { name: "Banner Ads", description: "Header and footer placements", icon: Layout },
    { name: "Native Ads", description: "Content-integrated advertising", icon: Layers },
    { name: "Interstitial", description: "Full-screen between content", icon: MousePointer },
    { name: "Rewarded", description: "User-initiated ad experiences", icon: Sparkles },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link 
                to="/agents" 
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to AI Team
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-4 mt-4">
            <motion.div
              initial={{ rotate: -10, scale: 0.9 }}
              animate={{ rotate: 0, scale: 1 }}
              className="p-3 rounded-xl bg-gradient-to-br from-orange-400 via-rose-500 to-pink-500 shadow-lg"
            >
              <Megaphone className="h-6 w-6 text-white" />
            </motion.div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-400 via-rose-500 to-pink-500 bg-clip-text text-transparent">
                Madison Ad Studio
              </h1>
              <p className="text-sm text-muted-foreground">
                Advertising Architect • Placement • UX Analysis • Campaigns
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full max-w-2xl grid-cols-4 mx-auto">
            <TabsTrigger value="placement" className="flex items-center gap-1.5">
              <Target className="h-4 w-4" />
              Placement
            </TabsTrigger>
            <TabsTrigger value="ux" className="flex items-center gap-1.5">
              <Eye className="h-4 w-4" />
              UX Analysis
            </TabsTrigger>
            <TabsTrigger value="campaigns" className="flex items-center gap-1.5">
              <Megaphone className="h-4 w-4" />
              Campaigns
            </TabsTrigger>
            <TabsTrigger value="performance" className="flex items-center gap-1.5">
              <BarChart3 className="h-4 w-4" />
              Performance
            </TabsTrigger>
          </TabsList>

          {/* Ad Placement Tab */}
          <TabsContent value="placement">
            <div className="max-w-4xl mx-auto space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-orange-500" />
                    Strategic Ad Placement
                    <Badge variant="outline" className="ml-2">Coming Soon</Badge>
                  </CardTitle>
                  <CardDescription>
                    Optimize ad positions without harming user experience
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {placementTypes.map((placement) => (
                      <div 
                        key={placement.name}
                        className="p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <div className="p-2 rounded-lg bg-orange-500/10">
                            <placement.icon className="h-5 w-5 text-orange-500" />
                          </div>
                          <h3 className="font-medium">{placement.name}</h3>
                        </div>
                        <p className="text-sm text-muted-foreground">{placement.description}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 p-4 rounded-lg bg-rose-500/10 border border-rose-500/20">
                    <p className="text-sm text-muted-foreground">
                      <strong className="text-rose-500">Madison says:</strong> "The best ads don't feel like ads. They feel like content users actually want to see. I'll help you find placements that generate revenue while keeping your users happy."
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* UX Analysis Tab */}
          <TabsContent value="ux">
            <div className="max-w-4xl mx-auto">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-5 w-5 text-orange-500" />
                    UX Impact Analysis
                    <Badge variant="outline" className="ml-2">Coming Soon</Badge>
                  </CardTitle>
                  <CardDescription>
                    Measure how ads affect user experience and engagement
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="text-center p-6 rounded-lg bg-muted/30">
                      <Users className="h-8 w-8 mx-auto mb-3 text-orange-500" />
                      <h4 className="font-medium mb-1">User Flow</h4>
                      <p className="text-xs text-muted-foreground">Track journey impact</p>
                    </div>
                    <div className="text-center p-6 rounded-lg bg-muted/30">
                      <MousePointer className="h-8 w-8 mx-auto mb-3 text-orange-500" />
                      <h4 className="font-medium mb-1">Engagement</h4>
                      <p className="text-xs text-muted-foreground">Measure interactions</p>
                    </div>
                    <div className="text-center p-6 rounded-lg bg-muted/30">
                      <Zap className="h-8 w-8 mx-auto mb-3 text-orange-500" />
                      <h4 className="font-medium mb-1">Load Impact</h4>
                      <p className="text-xs text-muted-foreground">Performance metrics</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Campaigns Tab */}
          <TabsContent value="campaigns">
            <div className="max-w-4xl mx-auto">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Megaphone className="h-5 w-5 text-orange-500" />
                    Campaign Management
                    <Badge variant="outline" className="ml-2">Coming Soon</Badge>
                  </CardTitle>
                  <CardDescription>
                    Create and manage advertising campaigns
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64 flex items-center justify-center border rounded-lg bg-muted/20">
                    <div className="text-center">
                      <Megaphone className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                      <p className="text-muted-foreground">Campaign manager coming soon</p>
                      <p className="text-sm text-muted-foreground/70 mt-1">Create, schedule, and optimize ad campaigns</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Performance Tab */}
          <TabsContent value="performance">
            <div className="max-w-4xl mx-auto">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-orange-500" />
                    Performance Tracking
                    <Badge variant="outline" className="ml-2">Coming Soon</Badge>
                  </CardTitle>
                  <CardDescription>
                    Monitor ad performance and ROI metrics
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg border bg-muted/30">
                      <TrendingUp className="h-6 w-6 mb-3 text-orange-500" />
                      <h4 className="font-medium mb-1">Revenue Metrics</h4>
                      <p className="text-sm text-muted-foreground">Track CPM, CPC, and total ad revenue</p>
                    </div>
                    <div className="p-4 rounded-lg border bg-muted/30">
                      <BarChart3 className="h-6 w-6 mb-3 text-orange-500" />
                      <h4 className="font-medium mb-1">Engagement Stats</h4>
                      <p className="text-sm text-muted-foreground">View rates, clicks, and conversions</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Back to Agents CTA */}
        <div className="max-w-4xl mx-auto mt-8 text-center">
          <Link to="/agents">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to AI Team
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
