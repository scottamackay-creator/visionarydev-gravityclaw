import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  Play, Pause, Download, Mic, Music, Volume2, 
  Image, Film, ExternalLink, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { Json } from '@/integrations/supabase/types';

export interface GeneratedMedia {
  id: string;
  type: string;
  prompt: string;
  style: string | null;
  url: string;
  credits_used: number;
  duration_seconds: number | null;
  created_at: string;
  metadata?: Json;
}

interface MediaHistoryPlayerProps {
  items: GeneratedMedia[];
  onRegenerate?: (item: GeneratedMedia) => void;
}

function AudioPlayer({ url, type }: { url: string; type: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const isValidUrl = url && url !== 'audio-generated' && url.startsWith('http');

  const togglePlay = () => {
    if (!audioRef.current || !isValidUrl) return;
    
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100);
  };

  const handleLoadedMetadata = () => {
    if (!audioRef.current) return;
    setDuration(audioRef.current.duration);
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setProgress(0);
  };

  const handleSeek = (value: number[]) => {
    if (!audioRef.current) return;
    const newTime = (value[0] / 100) * audioRef.current.duration;
    audioRef.current.currentTime = newTime;
    setProgress(value[0]);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isValidUrl) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Volume2 className="h-4 w-4" />
        <span>Audio not available for playback</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <audio
        ref={audioRef}
        src={url}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
        preload="metadata"
      />
      
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          className="h-10 w-10 rounded-full"
          onClick={togglePlay}
        >
          {isPlaying ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4 ml-0.5" />
          )}
        </Button>
        
        <div className="flex-1 space-y-1">
          <Slider
            value={[progress]}
            onValueChange={handleSeek}
            max={100}
            step={0.1}
            className="cursor-pointer"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{formatTime((progress / 100) * duration)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          asChild
        >
          <a href={url} download target="_blank" rel="noopener noreferrer">
            <Download className="h-4 w-4" />
          </a>
        </Button>
      </div>
    </div>
  );
}

export function MediaHistoryPlayer({ items, onRegenerate }: MediaHistoryPlayerProps) {
  const getIcon = (type: string) => {
    switch (type) {
      case 'voice': return <Mic className="h-5 w-5" />;
      case 'music': return <Music className="h-5 w-5" />;
      case 'sfx': return <Volume2 className="h-5 w-5" />;
      case 'image': return <Image className="h-5 w-5" />;
      case 'video': return <Film className="h-5 w-5" />;
      default: return <Volume2 className="h-5 w-5" />;
    }
  };

  const getIconColor = (type: string) => {
    switch (type) {
      case 'voice': return 'bg-purple-500/10 text-purple-500';
      case 'music': return 'bg-blue-500/10 text-blue-500';
      case 'sfx': return 'bg-amber-500/10 text-amber-500';
      case 'image': return 'bg-green-500/10 text-green-500';
      case 'video': return 'bg-pink-500/10 text-pink-500';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const isAudioType = (type: string) => ['voice', 'music', 'sfx'].includes(type);
  const isImageType = (type: string) => type === 'image';
  const isVideoType = (type: string) => type === 'video';

  if (items.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Volume2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>No generations yet</p>
        <p className="text-sm">Start creating with Aura to see your history here</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item, index) => (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
        >
          <Card className="hover:border-primary/30 transition-colors">
            <CardContent className="p-4">
              <div className="flex items-start gap-4">
                <div className={cn("p-2.5 rounded-lg", getIconColor(item.type))}>
                  {getIcon(item.type)}
                </div>
                
                <div className="flex-1 min-w-0 space-y-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="secondary" className="capitalize text-xs">
                        {item.type}
                      </Badge>
                      {item.style && (
                        <Badge variant="outline" className="capitalize text-xs">
                          {item.style}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground ml-auto">
                        {item.credits_used} credits
                      </span>
                    </div>
                    <p className="text-sm line-clamp-2">{item.prompt}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(item.created_at).toLocaleString()}
                      {item.duration_seconds && ` • ${item.duration_seconds}s`}
                    </p>
                  </div>

                  {/* Audio Player */}
                  {isAudioType(item.type) && (
                    <AudioPlayer url={item.url} type={item.type} />
                  )}

                  {/* Image Preview */}
                  {isImageType(item.type) && item.url && item.url !== 'audio-generated' && (
                    <div className="relative group">
                      <img
                        src={item.url}
                        alt={item.prompt}
                        className="w-full max-w-sm rounded-lg border"
                      />
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute top-2 right-2 p-2 bg-background/80 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </div>
                  )}

                  {/* Video Preview */}
                  {isVideoType(item.type) && item.url && item.url !== 'audio-generated' && (
                    <video
                      src={item.url}
                      controls
                      className="w-full max-w-sm rounded-lg border"
                    />
                  )}
                </div>

                {onRegenerate && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onRegenerate(item)}
                    title="Regenerate"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
