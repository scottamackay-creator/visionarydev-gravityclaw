import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mic, Plus, Trash2, Play, Pause, Save, 
  Volume2, Settings2, Sparkles, User
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

// ElevenLabs voice options
const VOICE_OPTIONS = [
  { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel', category: 'Professional' },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', category: 'Professional' },
  { id: 'IKne3meq5aSn9XLyUdCD', name: 'Charlie', category: 'Friendly' },
  { id: 'XrExE9yKIg1WjnnlVkGX', name: 'Matilda', category: 'Friendly' },
  { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', category: 'Narrator' },
  { id: 'FGY2WhTYpPnrIDTdsKH5', name: 'Laura', category: 'Narrator' },
  { id: 'TX3LPaxmHKxFdv7VOQHJ', name: 'Liam', category: 'Character' },
  { id: 'SAz9YHcvj6GT2YYXdXww', name: 'River', category: 'Character' },
  { id: 'nPczCjzI2devNBz1zQrb', name: 'Brian', category: 'Authoritative' },
];

interface VoicePersona {
  id: string;
  name: string;
  description: string | null;
  voice_id: string;
  provider: string;
  settings: {
    stability?: number;
    similarity_boost?: number;
    style?: number;
    speed?: number;
  } | null;
  is_default: boolean | null;
  brand_profile_id: string | null;
  created_at: string;
}

export function VoicePersonaManager() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreating, setIsCreating] = useState(false);
  const [editingPersona, setEditingPersona] = useState<VoicePersona | null>(null);
  const [previewAudio, setPreviewAudio] = useState<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  
  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [voiceId, setVoiceId] = useState(VOICE_OPTIONS[0].id);
  const [stability, setStability] = useState(0.5);
  const [similarity, setSimilarity] = useState(0.75);
  const [style, setStyle] = useState(0.5);
  const [speed, setSpeed] = useState(1.0);

  // Fetch personas
  const { data: personas, isLoading } = useQuery({
    queryKey: ['voice-personas'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('aura_voice_personas')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as VoicePersona[];
    },
  });

  // Fetch brand profiles for linking
  const { data: brandProfiles } = useQuery({
    queryKey: ['brand-profiles-select'],
    queryFn: async () => {
      const { data } = await supabase
        .from('brand_profiles')
        .select('id, name')
        .order('name');
      return data || [];
    },
  });

  // Create persona mutation
  const createPersona = useMutation({
    mutationFn: async (persona: Partial<VoicePersona>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('aura_voice_personas')
        .insert({
          name: persona.name || 'Untitled',
          description: persona.description,
          voice_id: persona.voice_id || VOICE_OPTIONS[0].id,
          settings: persona.settings as any,
          user_id: user.id,
          provider: 'elevenlabs',
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voice-personas'] });
      toast({ title: 'Voice persona created!' });
      resetForm();
      setIsCreating(false);
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create persona', description: error.message, variant: 'destructive' });
    },
  });

  // Delete persona mutation
  const deletePersona = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('aura_voice_personas')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voice-personas'] });
      toast({ title: 'Persona deleted' });
    },
  });

  // Set default persona mutation
  const setDefaultPersona = useMutation({
    mutationFn: async (id: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // First, unset all defaults for this user
      await supabase
        .from('aura_voice_personas')
        .update({ is_default: false })
        .eq('user_id', user.id);

      // Then set the new default
      const { error } = await supabase
        .from('aura_voice_personas')
        .update({ is_default: true })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voice-personas'] });
      toast({ title: 'Default voice updated' });
    },
  });

  const resetForm = () => {
    setName('');
    setDescription('');
    setVoiceId(VOICE_OPTIONS[0].id);
    setStability(0.5);
    setSimilarity(0.75);
    setStyle(0.5);
    setSpeed(1.0);
  };

  const handleCreate = () => {
    if (!name.trim()) {
      toast({ title: 'Please enter a name', variant: 'destructive' });
      return;
    }

    createPersona.mutate({
      name: name.trim(),
      description: description.trim() || null,
      voice_id: voiceId,
      settings: { stability, similarity_boost: similarity, style, speed },
    });
  };

  const handlePreview = async (persona: VoicePersona) => {
    if (playingId === persona.id && previewAudio) {
      previewAudio.pause();
      setPlayingId(null);
      return;
    }

    try {
      setPlayingId(persona.id);
      
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/aura-voice`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.session?.access_token || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            text: `Hello! This is ${persona.name} speaking. How can I help you today?`,
            voiceId: persona.voice_id,
            settings: persona.settings,
            returnBase64: true,
          }),
        }
      );

      const data = await response.json();
      if (data.audioContent) {
        const audio = new Audio(`data:audio/mpeg;base64,${data.audioContent}`);
        audio.onended = () => setPlayingId(null);
        setPreviewAudio(audio);
        await audio.play();
      }
    } catch (err) {
      console.error('Preview failed:', err);
      toast({ title: 'Preview failed', variant: 'destructive' });
      setPlayingId(null);
    }
  };

  const selectedVoice = VOICE_OPTIONS.find(v => v.id === voiceId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            Voice Personas
          </h2>
          <p className="text-sm text-muted-foreground">
            Create custom voice configurations for your brand
          </p>
        </div>
        
        <Dialog open={isCreating} onOpenChange={setIsCreating}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New Persona
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Create Voice Persona
              </DialogTitle>
              <DialogDescription>
                Configure a custom voice with specific settings
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Persona Name</Label>
                <Input
                  placeholder="e.g., Brand Narrator, Support Voice"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Description (optional)</Label>
                <Textarea
                  placeholder="When to use this voice..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label>Base Voice</Label>
                <Select value={voiceId} onValueChange={setVoiceId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VOICE_OPTIONS.map((voice) => (
                      <SelectItem key={voice.id} value={voice.id}>
                        {voice.name} ({voice.category})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Settings2 className="h-4 w-4" />
                  Voice Settings
                </div>

                <div className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Stability</span>
                      <span className="text-muted-foreground">{(stability * 100).toFixed(0)}%</span>
                    </div>
                    <Slider
                      value={[stability]}
                      onValueChange={([v]) => setStability(v)}
                      min={0}
                      max={1}
                      step={0.05}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Similarity</span>
                      <span className="text-muted-foreground">{(similarity * 100).toFixed(0)}%</span>
                    </div>
                    <Slider
                      value={[similarity]}
                      onValueChange={([v]) => setSimilarity(v)}
                      min={0}
                      max={1}
                      step={0.05}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Style</span>
                      <span className="text-muted-foreground">{(style * 100).toFixed(0)}%</span>
                    </div>
                    <Slider
                      value={[style]}
                      onValueChange={([v]) => setStyle(v)}
                      min={0}
                      max={1}
                      step={0.05}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Speed</span>
                      <span className="text-muted-foreground">{speed.toFixed(1)}x</span>
                    </div>
                    <Slider
                      value={[speed]}
                      onValueChange={([v]) => setSpeed(v)}
                      min={0.5}
                      max={2}
                      step={0.1}
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsCreating(false)}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1 gap-2"
                  onClick={handleCreate}
                  disabled={createPersona.isPending}
                >
                  <Save className="h-4 w-4" />
                  {createPersona.isPending ? 'Creating...' : 'Create Persona'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Personas List */}
      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">
          Loading personas...
        </div>
      ) : personas && personas.length > 0 ? (
        <div className="grid gap-4">
          <AnimatePresence>
            {personas.map((persona) => {
              const voice = VOICE_OPTIONS.find(v => v.id === persona.voice_id);
              const settings = persona.settings as VoicePersona['settings'];
              
              return (
                <motion.div
                  key={persona.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <Card className="hover:border-primary/30 transition-colors">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className="p-3 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                          <Mic className="h-5 w-5 text-purple-500" />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium">{persona.name}</h3>
                            {persona.is_default && (
                              <Badge variant="secondary" className="text-xs">Default</Badge>
                            )}
                          </div>
                          {persona.description && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {persona.description}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-2 mt-2">
                            <Badge variant="outline" className="text-xs">
                              {voice?.name || 'Custom'}
                            </Badge>
                            {settings && (
                              <>
                                <Badge variant="outline" className="text-xs">
                                  Stability: {((settings.stability || 0.5) * 100).toFixed(0)}%
                                </Badge>
                                <Badge variant="outline" className="text-xs">
                                  Speed: {settings.speed || 1}x
                                </Badge>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handlePreview(persona)}
                          >
                            {playingId === persona.id ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4" />
                            )}
                          </Button>
                          
                          {!persona.is_default && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDefaultPersona.mutate(persona.id)}
                            >
                              Set Default
                            </Button>
                          )}

                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => deletePersona.mutate(persona.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
              <Mic className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="font-medium mb-2">No Voice Personas Yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Create custom voice configurations for consistent brand audio
            </p>
            <Button onClick={() => setIsCreating(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Create First Persona
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
