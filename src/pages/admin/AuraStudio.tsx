import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Sparkles, Palette, Mic, Music, Volume2, 
  BarChart3, History, ArrowLeft
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AuraCreativePanel } from '@/components/aura/AuraCreativePanel';
import { AuraBrandSetup } from '@/components/aura/AuraBrandSetup';
import { AuraVoiceStudio } from '@/components/aura/AuraVoiceStudio';
import { AuraMusicStudio } from '@/components/aura/AuraMusicStudio';
import { VoicePersonaManager } from '@/components/aura/VoicePersonaManager';
import { MediaHistoryPlayer } from '@/components/aura/MediaHistoryPlayer';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export default function AuraStudio() {
  const [activeTab, setActiveTab] = useState('creative');

  // Fetch recent generations
  const { data: recentGenerations } = useQuery({
    queryKey: ['aura-generations'],
    queryFn: async () => {
      const { data } = await supabase
        .from('generated_media')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);
      return data || [];
    },
  });

  // Fetch brand profiles
  const { data: brandProfiles } = useQuery({
    queryKey: ['brand-profiles'],
    queryFn: async () => {
      const { data } = await supabase
        .from('brand_profiles')
        .select('*')
        .order('created_at', { ascending: false });
      return data || [];
    },
  });

  const stats = {
    totalGenerations: recentGenerations?.length || 0,
    voiceCount: recentGenerations?.filter(g => g.type === 'voice').length || 0,
    musicCount: recentGenerations?.filter(g => g.type === 'music').length || 0,
    sfxCount: recentGenerations?.filter(g => g.type === 'sfx').length || 0,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <Link 
              to="/agents" 
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to AI Team
            </Link>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="py-1.5">
                <BarChart3 className="h-3.5 w-3.5 mr-1.5" />
                {stats.totalGenerations} generations
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <motion.div
              initial={{ rotate: -10, scale: 0.9 }}
              animate={{ rotate: 0, scale: 1 }}
              className="p-3 rounded-xl bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500 shadow-lg"
            >
              <Sparkles className="h-6 w-6 text-white" />
            </motion.div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 bg-clip-text text-transparent">
                Aura Studio
              </h1>
              <p className="text-sm text-muted-foreground">
                Visual Creative Genius • Voice • Music • Brand DNA
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full max-w-3xl grid-cols-6 mx-auto">
            <TabsTrigger value="creative" className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4" />
              Create
            </TabsTrigger>
            <TabsTrigger value="voice" className="flex items-center gap-1.5">
              <Mic className="h-4 w-4" />
              Voice
            </TabsTrigger>
            <TabsTrigger value="music" className="flex items-center gap-1.5">
              <Music className="h-4 w-4" />
              Music
            </TabsTrigger>
            <TabsTrigger value="personas" className="flex items-center gap-1.5">
              <Volume2 className="h-4 w-4" />
              Personas
            </TabsTrigger>
            <TabsTrigger value="brand" className="flex items-center gap-1.5">
              <Palette className="h-4 w-4" />
              Brand
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-1.5">
              <History className="h-4 w-4" />
              History
            </TabsTrigger>
          </TabsList>

          {/* Quick Create Tab */}
          <TabsContent value="creative">
            <div className="max-w-2xl mx-auto">
              <AuraCreativePanel 
                onAudioGenerated={(url, type) => {
                  console.log('Generated:', type, url);
                }}
              />
            </div>
          </TabsContent>

          {/* Voice Studio Tab */}
          <TabsContent value="voice">
            <div className="max-w-3xl mx-auto">
              <AuraVoiceStudio />
            </div>
          </TabsContent>

          {/* Music Studio Tab */}
          <TabsContent value="music">
            <div className="max-w-3xl mx-auto">
              <AuraMusicStudio />
            </div>
          </TabsContent>

          {/* Voice Personas Tab */}
          <TabsContent value="personas">
            <div className="max-w-3xl mx-auto">
              <VoicePersonaManager />
            </div>
          </TabsContent>

          {/* Brand DNA Tab */}
          <TabsContent value="brand">
            <div className="max-w-2xl mx-auto space-y-6">
              <AuraBrandSetup 
                onBrandExtracted={(brand, profileId) => {
                  console.log('Brand extracted:', brand, profileId);
                }}
              />

              {/* Existing Brand Profiles */}
              {brandProfiles && brandProfiles.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Saved Brand Profiles</CardTitle>
                    <CardDescription>Your extracted brand DNA profiles</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {brandProfiles.map((profile: any) => (
                        <div 
                          key={profile.id}
                          className="p-4 rounded-lg border hover:border-primary/50 transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium">{profile.name}</h4>
                              <p className="text-sm text-muted-foreground">
                                Created {new Date(profile.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex gap-1">
                              {Object.values(profile.color_palette || {}).slice(0, 5).map((color: any, i: number) => (
                                <div
                                  key={i}
                                  className="w-6 h-6 rounded-full border"
                                  style={{ backgroundColor: color }}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* History Tab with Playable Media */}
          <TabsContent value="history">
            <Card className="max-w-4xl mx-auto">
              <CardHeader>
                <CardTitle>Generation History</CardTitle>
                <CardDescription>Your recent creative generations with playback</CardDescription>
              </CardHeader>
              <CardContent>
                <MediaHistoryPlayer items={recentGenerations || []} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
