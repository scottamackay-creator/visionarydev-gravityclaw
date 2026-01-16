import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mic, Play, Pause, Square, Download, Volume2, 
  Loader2, Wand2, RotateCcw, Clock, Waves
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useAura } from '@/hooks/useAura';

interface AuraVoiceStudioProps {
  onVoiceGenerated?: (audioUrl: string) => void;
  className?: string;
}

const VOICE_CHARACTERS = [
  { id: 'professional_female', name: 'Sarah', role: 'Professional', icon: '👩‍💼', description: 'Clear, confident, corporate' },
  { id: 'professional_male', name: 'Daniel', role: 'Professional', icon: '👨‍💼', description: 'Authoritative, trustworthy' },
  { id: 'friendly_female', name: 'Matilda', role: 'Friendly', icon: '😊', description: 'Warm, approachable, casual' },
  { id: 'friendly_male', name: 'Charlie', role: 'Friendly', icon: '🙂', description: 'Conversational, relaxed' },
  { id: 'narrator_deep', name: 'George', role: 'Narrator', icon: '📖', description: 'Deep, cinematic, dramatic' },
  { id: 'narrator_warm', name: 'Laura', role: 'Narrator', icon: '🎭', description: 'Storytelling, engaging' },
  { id: 'energetic', name: 'Liam', role: 'Energetic', icon: '⚡', description: 'Upbeat, exciting, dynamic' },
  { id: 'calm', name: 'River', role: 'Calm', icon: '🌊', description: 'Soothing, meditative, peaceful' },
  { id: 'authoritative', name: 'Brian', role: 'Authoritative', icon: '🎯', description: 'Commanding, serious, news-style' },
];

export function AuraVoiceStudio({
  onVoiceGenerated,
  className = '',
}: AuraVoiceStudioProps) {
  const aura = useAura();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  const [text, setText] = useState('');
  const [selectedVoice, setSelectedVoice] = useState('professional_female');
  const [speed, setSpeed] = useState([1.0]);
  const [stability, setStability] = useState([0.5]);
  
  const [generatedAudio, setGeneratedAudio] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  // Track playback progress
  useEffect(() => {
    if (!audioRef.current) return;
    
    const audio = audioRef.current;
    
    const updateProgress = () => {
      if (audio.duration) {
        setPlaybackProgress((audio.currentTime / audio.duration) * 100);
      }
    };
    
    const handleEnded = () => {
      setIsPlaying(false);
      setPlaybackProgress(0);
    };
    
    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };
    
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    
    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
    };
  }, [generatedAudio]);

  const handleGenerate = async () => {
    if (!text.trim()) return;
    
    const audioUrl = await aura.generateVoice({
      text,
      voicePreset: selectedVoice as any,
      settings: {
        speed: speed[0],
        stability: stability[0],
      }
    });
    
    if (audioUrl) {
      setGeneratedAudio(audioUrl);
      onVoiceGenerated?.(audioUrl);
    }
  };

  const togglePlayback = () => {
    if (!audioRef.current) return;
    
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const stopPlayback = () => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    setIsPlaying(false);
    setPlaybackProgress(0);
  };

  const handleDownload = () => {
    if (!generatedAudio) return;
    const link = document.createElement('a');
    link.href = generatedAudio;
    link.download = `aura-voice-${Date.now()}.mp3`;
    link.click();
  };

  const selectedChar = VOICE_CHARACTERS.find(v => v.id === selectedVoice);
  const estimatedCredits = Math.ceil(text.length / 1000) * 3;
  const estimatedDuration = Math.ceil(text.length / 15);

  return (
    <Card className={`overflow-hidden ${className}`}>
      <CardHeader className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-b">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500">
            <Mic className="h-5 w-5 text-white" />
          </div>
          <div>
            <CardTitle>Aura Voice Studio</CardTitle>
            <CardDescription>Generate professional voiceovers with AI</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Voice Character Selection */}
        <div className="space-y-3">
          <label className="text-sm font-medium">Voice Character</label>
          <div className="grid grid-cols-3 gap-2">
            {VOICE_CHARACTERS.slice(0, 6).map((voice) => (
              <button
                key={voice.id}
                onClick={() => setSelectedVoice(voice.id)}
                className={`p-3 rounded-lg border-2 text-left transition-all ${
                  selectedVoice === voice.id
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
                }`}
              >
                <div className="text-xl mb-1">{voice.icon}</div>
                <div className="font-medium text-sm">{voice.name}</div>
                <div className="text-xs text-muted-foreground">{voice.role}</div>
              </button>
            ))}
          </div>
          
          {/* All voices dropdown */}
          <Select value={selectedVoice} onValueChange={setSelectedVoice}>
            <SelectTrigger>
              <SelectValue>
                {selectedChar && (
                  <span className="flex items-center gap-2">
                    <span>{selectedChar.icon}</span>
                    <span>{selectedChar.name} - {selectedChar.description}</span>
                  </span>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {VOICE_CHARACTERS.map((voice) => (
                <SelectItem key={voice.id} value={voice.id}>
                  <span className="flex items-center gap-2">
                    <span>{voice.icon}</span>
                    <span>{voice.name}</span>
                    <span className="text-muted-foreground">- {voice.description}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Text Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Script</label>
            <span className="text-xs text-muted-foreground">
              {text.length}/5000 characters
            </span>
          </div>
          <Textarea
            placeholder="Enter your script here. Aura will bring your words to life with natural, expressive speech..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            className="resize-none text-base"
          />
        </div>

        {/* Voice Settings */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Speed: {speed[0].toFixed(1)}x</label>
            <Slider
              value={speed}
              onValueChange={setSpeed}
              min={0.7}
              max={1.2}
              step={0.1}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Stability: {Math.round(stability[0] * 100)}%</label>
            <Slider
              value={stability}
              onValueChange={setStability}
              min={0}
              max={1}
              step={0.1}
            />
          </div>
        </div>

        {/* Estimates */}
        <div className="flex items-center justify-between text-sm text-muted-foreground p-3 rounded-lg bg-muted/50">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              ~{estimatedDuration}s audio
            </span>
            <span className="flex items-center gap-1.5">
              <Wand2 className="h-4 w-4" />
              {estimatedCredits} credits
            </span>
          </div>
        </div>

        {/* Generate Button */}
        <Button
          onClick={handleGenerate}
          disabled={!text.trim() || aura.isGeneratingVoice}
          className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
          size="lg"
        >
          {aura.isGeneratingVoice ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Generating Voice...
            </>
          ) : (
            <>
              <Wand2 className="mr-2 h-5 w-5" />
              Generate Voiceover
            </>
          )}
        </Button>

        {/* Audio Player */}
        <AnimatePresence>
          {generatedAudio && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="p-4 rounded-xl bg-gradient-to-r from-purple-500/10 to-pink-500/10 border space-y-4"
            >
              <audio ref={audioRef} src={generatedAudio} />
              
              {/* Waveform visualization placeholder */}
              <div className="h-16 rounded-lg bg-muted/50 flex items-center justify-center overflow-hidden">
                <div className="flex items-end gap-0.5 h-12">
                  {Array.from({ length: 40 }).map((_, i) => (
                    <motion.div
                      key={i}
                      className="w-1 bg-primary/60 rounded-full"
                      animate={{
                        height: isPlaying 
                          ? [8, Math.random() * 32 + 8, 8]
                          : 8
                      }}
                      transition={{
                        duration: 0.5,
                        repeat: isPlaying ? Infinity : 0,
                        delay: i * 0.02
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Progress bar */}
              <Progress value={playbackProgress} className="h-1.5" />
              
              {/* Controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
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
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={stopPlayback}
                    className="h-10 w-10 rounded-full"
                  >
                    <Square className="h-4 w-4" />
                  </Button>
                  <span className="text-sm text-muted-foreground ml-2">
                    {Math.floor(playbackProgress * duration / 100)}s / {Math.floor(duration)}s
                  </span>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setGeneratedAudio(null)}>
                    <RotateCcw className="h-4 w-4 mr-1.5" />
                    Regenerate
                  </Button>
                  <Button size="sm" onClick={handleDownload}>
                    <Download className="h-4 w-4 mr-1.5" />
                    Download
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error */}
        {aura.error && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            {aura.error}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default AuraVoiceStudio;
