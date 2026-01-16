import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Music, Play, Pause, Square, Download, 
  Loader2, Wand2, RotateCcw, Clock, Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useAura } from '@/hooks/useAura';

interface AuraMusicStudioProps {
  onMusicGenerated?: (audioUrl: string) => void;
  className?: string;
}

const MUSIC_GENRES = [
  { id: 'corporate', label: 'Corporate', emoji: '💼', mood: 'Professional', color: 'from-blue-500 to-cyan-500' },
  { id: 'cinematic', label: 'Cinematic', emoji: '🎬', mood: 'Epic', color: 'from-purple-500 to-pink-500' },
  { id: 'upbeat', label: 'Upbeat', emoji: '🎉', mood: 'Energetic', color: 'from-yellow-500 to-orange-500' },
  { id: 'ambient', label: 'Ambient', emoji: '🌙', mood: 'Calm', color: 'from-indigo-500 to-blue-500' },
  { id: 'electronic', label: 'Electronic', emoji: '🎧', mood: 'Modern', color: 'from-cyan-500 to-teal-500' },
  { id: 'acoustic', label: 'Acoustic', emoji: '🎸', mood: 'Organic', color: 'from-amber-500 to-yellow-500' },
  { id: 'jazz', label: 'Jazz', emoji: '🎷', mood: 'Smooth', color: 'from-rose-500 to-pink-500' },
  { id: 'epic', label: 'Epic', emoji: '⚔️', mood: 'Intense', color: 'from-red-500 to-orange-500' },
  { id: 'minimal', label: 'Minimal', emoji: '◻️', mood: 'Subtle', color: 'from-gray-500 to-zinc-500' },
  { id: 'playful', label: 'Playful', emoji: '🎪', mood: 'Fun', color: 'from-pink-500 to-purple-500' },
];

export function AuraMusicStudio({
  onMusicGenerated,
  className = '',
}: AuraMusicStudioProps) {
  const aura = useAura();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  const [selectedGenre, setSelectedGenre] = useState('upbeat');
  const [duration, setDuration] = useState([30]);
  const [customPrompt, setCustomPrompt] = useState('');
  
  const [generatedAudio, setGeneratedAudio] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);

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
      setAudioDuration(audio.duration);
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
    const audioUrl = await aura.generateMusic({
      prompt: customPrompt,
      preset: selectedGenre as any,
      duration: duration[0],
    });
    
    if (audioUrl) {
      setGeneratedAudio(audioUrl);
      onMusicGenerated?.(audioUrl);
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
    link.download = `aura-music-${selectedGenre}-${Date.now()}.mp3`;
    link.click();
  };

  const selectedGenreInfo = MUSIC_GENRES.find(g => g.id === selectedGenre);
  const creditCost = duration[0] <= 30 ? 8 : 12;

  return (
    <Card className={`overflow-hidden ${className}`}>
      <CardHeader className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border-b">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500">
            <Music className="h-5 w-5 text-white" />
          </div>
          <div>
            <CardTitle>Aura Music Studio</CardTitle>
            <CardDescription>Generate custom background music with AI</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Genre Selection */}
        <div className="space-y-3">
          <label className="text-sm font-medium">Music Genre</label>
          <div className="grid grid-cols-5 gap-2">
            {MUSIC_GENRES.map((genre) => (
              <button
                key={genre.id}
                onClick={() => setSelectedGenre(genre.id)}
                className={`p-3 rounded-lg border-2 text-center transition-all ${
                  selectedGenre === genre.id
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
                }`}
              >
                <div className="text-2xl mb-1">{genre.emoji}</div>
                <div className="font-medium text-xs">{genre.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Selected Genre Info */}
        {selectedGenreInfo && (
          <motion.div
            key={selectedGenreInfo.id}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-4 rounded-lg bg-gradient-to-r ${selectedGenreInfo.color} text-white`}
          >
            <div className="flex items-center gap-3">
              <span className="text-3xl">{selectedGenreInfo.emoji}</span>
              <div>
                <h4 className="font-semibold">{selectedGenreInfo.label}</h4>
                <p className="text-sm opacity-90">{selectedGenreInfo.mood} mood • Perfect for {
                  selectedGenreInfo.id === 'corporate' ? 'presentations & ads' :
                  selectedGenreInfo.id === 'cinematic' ? 'trailers & intros' :
                  selectedGenreInfo.id === 'upbeat' ? 'social media & vlogs' :
                  selectedGenreInfo.id === 'ambient' ? 'meditation & focus' :
                  selectedGenreInfo.id === 'electronic' ? 'tech demos & gaming' :
                  selectedGenreInfo.id === 'acoustic' ? 'storytelling & podcasts' :
                  selectedGenreInfo.id === 'jazz' ? 'lounges & restaurants' :
                  selectedGenreInfo.id === 'epic' ? 'action sequences' :
                  selectedGenreInfo.id === 'minimal' ? 'subtle backgrounds' :
                  'apps & games'
                }</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Duration */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Duration</label>
            <Badge variant="secondary">
              <Clock className="h-3 w-3 mr-1" />
              {duration[0]} seconds
            </Badge>
          </div>
          <Slider
            value={duration}
            onValueChange={setDuration}
            min={15}
            max={60}
            step={15}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>15s</span>
            <span>30s</span>
            <span>45s</span>
            <span>60s</span>
          </div>
        </div>

        {/* Custom Prompt */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Custom Details (optional)</label>
          <Textarea
            placeholder="Add specific details: 'with piano melody building to crescendo', 'featuring soft drums and synth pads'..."
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            rows={2}
            className="resize-none"
          />
        </div>

        {/* Cost Info */}
        <div className="flex items-center justify-between text-sm p-3 rounded-lg bg-muted/50">
          <span className="text-muted-foreground">Generation cost</span>
          <span className="font-medium flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-primary" />
            {creditCost} credits
          </span>
        </div>

        {/* Generate Button */}
        <Button
          onClick={handleGenerate}
          disabled={aura.isGeneratingMusic}
          className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
          size="lg"
        >
          {aura.isGeneratingMusic ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Composing Music...
            </>
          ) : (
            <>
              <Wand2 className="mr-2 h-5 w-5" />
              Generate Music Track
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
              className="p-4 rounded-xl bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border space-y-4"
            >
              <audio ref={audioRef} src={generatedAudio} />
              
              {/* Waveform */}
              <div className="h-20 rounded-lg bg-muted/50 flex items-center justify-center overflow-hidden">
                <div className="flex items-end gap-1 h-16">
                  {Array.from({ length: 50 }).map((_, i) => (
                    <motion.div
                      key={i}
                      className="w-1.5 bg-gradient-to-t from-blue-500 to-cyan-500 rounded-full"
                      animate={{
                        height: isPlaying 
                          ? [12, Math.random() * 48 + 12, 12]
                          : 12
                      }}
                      transition={{
                        duration: 0.4 + Math.random() * 0.4,
                        repeat: isPlaying ? Infinity : 0,
                        delay: i * 0.015
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Progress */}
              <Progress value={playbackProgress} className="h-2" />
              
              {/* Controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    size="icon"
                    variant="secondary"
                    onClick={togglePlayback}
                    className="h-12 w-12 rounded-full"
                  >
                    {isPlaying ? (
                      <Pause className="h-5 w-5" />
                    ) : (
                      <Play className="h-5 w-5 ml-0.5" />
                    )}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={stopPlayback}
                  >
                    <Square className="h-4 w-4" />
                  </Button>
                  <span className="text-sm text-muted-foreground ml-2">
                    {Math.floor(playbackProgress * audioDuration / 100)}s / {Math.floor(audioDuration)}s
                  </span>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setGeneratedAudio(null)}>
                    <RotateCcw className="h-4 w-4 mr-1.5" />
                    New Track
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

        {aura.error && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            {aura.error}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default AuraMusicStudio;
