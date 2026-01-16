import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Image, Film, Mic, Music, Volume2, 
  Palette, Wand2, Loader2, Play, Pause, Download,
  ChevronDown, Settings, Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useAura, AuraIntent } from '@/hooks/useAura';

interface AuraCreativePanelProps {
  brandProfileId?: string;
  onImageGenerated?: (url: string) => void;
  onVideoGenerated?: (url: string) => void;
  onAudioGenerated?: (url: string, type: 'voice' | 'music' | 'sfx') => void;
  className?: string;
}

const VOICE_PRESETS = [
  { value: 'professional_female', label: 'Sarah (Professional)', icon: '👩‍💼' },
  { value: 'professional_male', label: 'Daniel (Professional)', icon: '👨‍💼' },
  { value: 'friendly_female', label: 'Matilda (Friendly)', icon: '😊' },
  { value: 'friendly_male', label: 'Charlie (Friendly)', icon: '🙂' },
  { value: 'narrator_deep', label: 'George (Narrator)', icon: '📖' },
  { value: 'narrator_warm', label: 'Laura (Narrator)', icon: '🎭' },
  { value: 'energetic', label: 'Liam (Energetic)', icon: '⚡' },
  { value: 'calm', label: 'River (Calm)', icon: '🌊' },
  { value: 'authoritative', label: 'Brian (Authoritative)', icon: '🎯' },
];

const MUSIC_PRESETS = [
  { value: 'corporate', label: 'Corporate', description: 'Professional & inspiring' },
  { value: 'cinematic', label: 'Cinematic', description: 'Epic & emotional' },
  { value: 'upbeat', label: 'Upbeat', description: 'Energetic & positive' },
  { value: 'ambient', label: 'Ambient', description: 'Calm & atmospheric' },
  { value: 'electronic', label: 'Electronic', description: 'Modern & dynamic' },
  { value: 'acoustic', label: 'Acoustic', description: 'Warm & organic' },
  { value: 'jazz', label: 'Jazz', description: 'Sophisticated & smooth' },
  { value: 'epic', label: 'Epic', description: 'Powerful & intense' },
  { value: 'minimal', label: 'Minimal', description: 'Subtle & clean' },
  { value: 'playful', label: 'Playful', description: 'Fun & lighthearted' },
];

const SFX_PRESETS = [
  { value: 'click', label: 'Button Click', category: 'UI' },
  { value: 'success', label: 'Success Chime', category: 'UI' },
  { value: 'error', label: 'Error Alert', category: 'UI' },
  { value: 'notification', label: 'Notification', category: 'UI' },
  { value: 'whoosh', label: 'Whoosh', category: 'Transition' },
  { value: 'pop', label: 'Pop', category: 'Transition' },
  { value: 'reveal', label: 'Reveal', category: 'Transition' },
  { value: 'complete', label: 'Complete', category: 'Action' },
  { value: 'send', label: 'Send', category: 'Action' },
];

export function AuraCreativePanel({
  brandProfileId,
  onImageGenerated,
  onVideoGenerated,
  onAudioGenerated,
  className = '',
}: AuraCreativePanelProps) {
  const aura = useAura();
  const [activeTab, setActiveTab] = useState<AuraIntent>('voice');
  const [prompt, setPrompt] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  // Voice state
  const [voicePreset, setVoicePreset] = useState('professional_female');
  const [voiceText, setVoiceText] = useState('');
  const [voiceSpeed, setVoiceSpeed] = useState([1.0]);
  
  // Music state
  const [musicPreset, setMusicPreset] = useState('upbeat');
  const [musicDuration, setMusicDuration] = useState([30]);
  const [musicPrompt, setMusicPrompt] = useState('');
  
  // SFX state
  const [sfxPreset, setSfxPreset] = useState('click');
  const [sfxPrompt, setSfxPrompt] = useState('');
  
  // Audio playback
  const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [generatedAudioUrl, setGeneratedAudioUrl] = useState<string | null>(null);

  const handleGenerateVoice = async () => {
    if (!voiceText.trim()) return;
    
    const audioUrl = await aura.generateVoice({
      text: voiceText,
      voicePreset: voicePreset as any,
      settings: { speed: voiceSpeed[0] }
    });
    
    if (audioUrl) {
      setGeneratedAudioUrl(audioUrl);
      onAudioGenerated?.(audioUrl, 'voice');
    }
  };

  const handleGenerateMusic = async () => {
    const audioUrl = await aura.generateMusic({
      prompt: musicPrompt,
      preset: musicPreset as any,
      duration: musicDuration[0],
    });
    
    if (audioUrl) {
      setGeneratedAudioUrl(audioUrl);
      onAudioGenerated?.(audioUrl, 'music');
    }
  };

  const handleGenerateSfx = async () => {
    const audioUrl = await aura.generateSfx({
      prompt: sfxPrompt,
      preset: sfxPreset as any,
    });
    
    if (audioUrl) {
      setGeneratedAudioUrl(audioUrl);
      onAudioGenerated?.(audioUrl, 'sfx');
    }
  };

  const togglePlayback = () => {
    if (!generatedAudioUrl) return;
    
    if (currentAudio && isPlaying) {
      currentAudio.pause();
      setIsPlaying(false);
    } else {
      const audio = new Audio(generatedAudioUrl);
      audio.onended = () => setIsPlaying(false);
      audio.play();
      setCurrentAudio(audio);
      setIsPlaying(true);
    }
  };

  const handleDownload = () => {
    if (!generatedAudioUrl) return;
    
    const link = document.createElement('a');
    link.href = generatedAudioUrl;
    link.download = `aura-${activeTab}-${Date.now()}.mp3`;
    link.click();
  };

  const isGenerating = aura.isGeneratingVoice || aura.isGeneratingMusic || aura.isGeneratingSfx;

  return (
    <Card className={`bg-gradient-to-br from-background to-muted/30 ${className}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <CardTitle className="text-lg">Aura Creative Studio</CardTitle>
            <CardDescription>Generate voice, music & sound effects with AI</CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as AuraIntent)}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="voice" className="flex items-center gap-1.5">
              <Mic className="h-3.5 w-3.5" />
              Voice
            </TabsTrigger>
            <TabsTrigger value="music" className="flex items-center gap-1.5">
              <Music className="h-3.5 w-3.5" />
              Music
            </TabsTrigger>
            <TabsTrigger value="sfx" className="flex items-center gap-1.5">
              <Volume2 className="h-3.5 w-3.5" />
              SFX
            </TabsTrigger>
          </TabsList>

          {/* Voice Tab */}
          <TabsContent value="voice" className="space-y-4 mt-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Voice Character</label>
              <Select value={voicePreset} onValueChange={setVoicePreset}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VOICE_PRESETS.map((preset) => (
                    <SelectItem key={preset.value} value={preset.value}>
                      <span className="flex items-center gap-2">
                        <span>{preset.icon}</span>
                        <span>{preset.label}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Text to Speak</label>
              <Textarea
                placeholder="Enter the text you want Aura to speak..."
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                rows={4}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                {voiceText.length}/5000 characters • ~{Math.ceil(voiceText.length / 1000) * 3} credits
              </p>
            </div>

            <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="w-full justify-between">
                  <span className="flex items-center gap-1.5">
                    <Settings className="h-3.5 w-3.5" />
                    Advanced Settings
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-4 pt-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Speed: {voiceSpeed[0].toFixed(1)}x</label>
                  <Slider
                    value={voiceSpeed}
                    onValueChange={setVoiceSpeed}
                    min={0.7}
                    max={1.2}
                    step={0.1}
                  />
                </div>
              </CollapsibleContent>
            </Collapsible>

            <Button 
              onClick={handleGenerateVoice} 
              disabled={!voiceText.trim() || aura.isGeneratingVoice}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              {aura.isGeneratingVoice ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating Voice...
                </>
              ) : (
                <>
                  <Wand2 className="mr-2 h-4 w-4" />
                  Generate Voice
                </>
              )}
            </Button>
          </TabsContent>

          {/* Music Tab */}
          <TabsContent value="music" className="space-y-4 mt-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Music Style</label>
              <div className="grid grid-cols-2 gap-2">
                {MUSIC_PRESETS.slice(0, 6).map((preset) => (
                  <button
                    key={preset.value}
                    onClick={() => setMusicPreset(preset.value)}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      musicPreset === preset.value 
                        ? 'border-primary bg-primary/10' 
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="font-medium text-sm">{preset.label}</div>
                    <div className="text-xs text-muted-foreground">{preset.description}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Duration: {musicDuration[0]}s</label>
              <Slider
                value={musicDuration}
                onValueChange={setMusicDuration}
                min={15}
                max={60}
                step={15}
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>15s (8 credits)</span>
                <span>30s (8 credits)</span>
                <span>60s (12 credits)</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Custom Description (optional)</label>
              <Textarea
                placeholder="Add custom details: 'with piano melody', 'building to crescendo'..."
                value={musicPrompt}
                onChange={(e) => setMusicPrompt(e.target.value)}
                rows={2}
                className="resize-none"
              />
            </div>

            <Button 
              onClick={handleGenerateMusic} 
              disabled={aura.isGeneratingMusic}
              className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
            >
              {aura.isGeneratingMusic ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Composing Music...
                </>
              ) : (
                <>
                  <Music className="mr-2 h-4 w-4" />
                  Generate Music
                </>
              )}
            </Button>
          </TabsContent>

          {/* SFX Tab */}
          <TabsContent value="sfx" className="space-y-4 mt-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Quick Presets</label>
              <div className="flex flex-wrap gap-2">
                {SFX_PRESETS.map((preset) => (
                  <Badge
                    key={preset.value}
                    variant={sfxPreset === preset.value ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => setSfxPreset(preset.value)}
                  >
                    {preset.label}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Custom Sound (optional)</label>
              <Textarea
                placeholder="Describe your sound: 'magical sparkle with echo', 'futuristic beep'..."
                value={sfxPrompt}
                onChange={(e) => setSfxPrompt(e.target.value)}
                rows={2}
                className="resize-none"
              />
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Cost: 2 credits</span>
              <Badge variant="secondary">
                <Zap className="h-3 w-3 mr-1" />
                Fast Generation
              </Badge>
            </div>

            <Button 
              onClick={handleGenerateSfx} 
              disabled={aura.isGeneratingSfx}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
            >
              {aura.isGeneratingSfx ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Sound...
                </>
              ) : (
                <>
                  <Volume2 className="mr-2 h-4 w-4" />
                  Generate Sound Effect
                </>
              )}
            </Button>
          </TabsContent>
        </Tabs>

        {/* Audio Player */}
        <AnimatePresence>
          {generatedAudioUrl && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 rounded-lg bg-muted/50 border"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Button
                    size="icon"
                    variant="secondary"
                    onClick={togglePlayback}
                    className="h-10 w-10 rounded-full"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4 ml-0.5" />
                    )}
                  </Button>
                  <div>
                    <p className="font-medium text-sm">Generated Audio</p>
                    <p className="text-xs text-muted-foreground capitalize">{activeTab}</p>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={handleDownload}>
                  <Download className="h-4 w-4 mr-1.5" />
                  Download
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Display */}
        {aura.error && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            {aura.error}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default AuraCreativePanel;
