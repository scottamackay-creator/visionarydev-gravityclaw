import { useState } from "react";
import { useGrokProfile, GrokProfile } from "@/hooks/useGrokProfile";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Settings2, 
  MessageCircle, 
  Palette, 
  Code2, 
  X,
  Plus,
  Sparkles
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const COMMUNICATION_STYLES = [
  { value: "concise", label: "Concise", description: "Short, to-the-point responses" },
  { value: "detailed", label: "Detailed", description: "Thorough explanations" },
  { value: "balanced", label: "Balanced", description: "Mix of brevity and detail" },
  { value: "casual", label: "Casual", description: "Relaxed, conversational" },
  { value: "technical", label: "Technical", description: "Deep technical focus" },
] as const;

const TONE_OPTIONS = [
  { value: "friendly", label: "Friendly", emoji: "😊" },
  { value: "professional", label: "Professional", emoji: "💼" },
  { value: "playful", label: "Playful", emoji: "🎉" },
  { value: "direct", label: "Direct", emoji: "🎯" },
] as const;

const RESPONSE_LENGTHS = [
  { value: "short", label: "Short", description: "Quick answers" },
  { value: "medium", label: "Medium", description: "Balanced responses" },
  { value: "detailed", label: "Detailed", description: "In-depth explanations" },
] as const;

const POPULAR_FRAMEWORKS = [
  "React", "Vue", "Angular", "Svelte", "Next.js", 
  "TailwindCSS", "Bootstrap", "SASS", "TypeScript", "Node.js"
];

const POPULAR_UI_LIBRARIES = [
  "shadcn/ui", "Material UI", "Chakra UI", "Ant Design", 
  "Radix UI", "Headless UI", "DaisyUI", "Mantine"
];

const COLOR_SCHEMES = [
  { value: "dark", label: "Dark Mode", color: "bg-zinc-900" },
  { value: "light", label: "Light Mode", color: "bg-zinc-100" },
  { value: "auto", label: "System", color: "bg-gradient-to-r from-zinc-900 to-zinc-100" },
];

const DESIGN_STYLES = [
  "Minimal", "Modern", "Glassmorphism", "Brutalist", 
  "Playful", "Corporate", "Artistic", "Retro"
];

interface UserPreferencesPanelProps {
  className?: string;
}

export function UserPreferencesPanel({ className }: UserPreferencesPanelProps) {
  const { 
    profile, 
    loading, 
    updateCommunicationStyle, 
    updateTechPreferences,
    updateDesignPreferences
  } = useGrokProfile();
  
  const [open, setOpen] = useState(false);
  const [newFramework, setNewFramework] = useState("");
  const [newUiLibrary, setNewUiLibrary] = useState("");
  const [saving, setSaving] = useState(false);

  const handleCommunicationUpdate = async (
    field: 'communication_style' | 'preferred_tone' | 'response_length_preference',
    value: string
  ) => {
    setSaving(true);
    let success = false;
    
    if (field === 'communication_style') {
      success = await updateCommunicationStyle(
        value as GrokProfile['communication_style'],
        profile?.preferred_tone,
        profile?.response_length_preference
      );
    } else if (field === 'preferred_tone') {
      success = await updateCommunicationStyle(
        profile?.communication_style || 'balanced',
        value as GrokProfile['preferred_tone'],
        profile?.response_length_preference
      );
    } else {
      success = await updateCommunicationStyle(
        profile?.communication_style || 'balanced',
        profile?.preferred_tone,
        value as GrokProfile['response_length_preference']
      );
    }
    
    setSaving(false);
    if (success) {
      toast.success("Preferences updated!");
    }
  };

  const handleAddFramework = async (framework: string) => {
    if (!framework.trim()) return;
    const existing = profile?.preferred_frameworks || [];
    if (existing.includes(framework)) return;
    
    setSaving(true);
    const success = await updateTechPreferences([...existing, framework]);
    setSaving(false);
    if (success) {
      setNewFramework("");
      toast.success(`Added ${framework}`);
    }
  };

  const handleRemoveFramework = async (framework: string) => {
    const existing = profile?.preferred_frameworks || [];
    setSaving(true);
    await updateTechPreferences(existing.filter(f => f !== framework));
    setSaving(false);
  };

  const handleAddUiLibrary = async (library: string) => {
    if (!library.trim()) return;
    const existing = profile?.preferred_ui_libraries || [];
    if (existing.includes(library)) return;
    
    setSaving(true);
    const success = await updateTechPreferences(
      profile?.preferred_frameworks,
      [...existing, library]
    );
    setSaving(false);
    if (success) {
      setNewUiLibrary("");
      toast.success(`Added ${library}`);
    }
  };

  const handleRemoveUiLibrary = async (library: string) => {
    const existing = profile?.preferred_ui_libraries || [];
    setSaving(true);
    await updateTechPreferences(
      profile?.preferred_frameworks,
      existing.filter(l => l !== library)
    );
    setSaving(false);
  };

  const handleDesignUpdate = async (field: string, value: unknown) => {
    setSaving(true);
    const currentPrefs = (profile?.design_preferences || {}) as Record<string, unknown>;
    await updateDesignPreferences({ ...currentPrefs, [field]: value });
    setSaving(false);
    toast.success("Design preference updated!");
  };

  const currentStyle = profile?.communication_style || 'balanced';
  const currentTone = profile?.preferred_tone || 'friendly';
  const currentLength = profile?.response_length_preference || 'medium';
  const currentDesignPrefs = (profile?.design_preferences || {}) as Record<string, unknown>;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className={cn("gap-2", className)}
        >
          <Settings2 className="w-4 h-4" />
          <span className="hidden sm:inline">Preferences</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Preferences
          </SheetTitle>
          <SheetDescription>
            Customize how Grok communicates with you. These preferences personalize every AI interaction.
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="h-[calc(100vh-140px)] mt-6 pr-4">
          <div className="space-y-8">
            {/* Communication Style Section */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <MessageCircle className="w-4 h-4 text-primary" />
                <h3 className="font-semibold">Communication Style</h3>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Response Style</Label>
                  <Select
                    value={currentStyle}
                    onValueChange={(v) => handleCommunicationUpdate('communication_style', v)}
                    disabled={loading || saving}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COMMUNICATION_STYLES.map((style) => (
                        <SelectItem key={style.value} value={style.value}>
                          <div className="flex flex-col">
                            <span>{style.label}</span>
                            <span className="text-xs text-muted-foreground">{style.description}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Tone</Label>
                  <div className="flex flex-wrap gap-2">
                    {TONE_OPTIONS.map((tone) => (
                      <Button
                        key={tone.value}
                        variant={currentTone === tone.value ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleCommunicationUpdate('preferred_tone', tone.value)}
                        disabled={loading || saving}
                        className="gap-1"
                      >
                        <span>{tone.emoji}</span>
                        <span>{tone.label}</span>
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Response Length</Label>
                  <div className="flex gap-2">
                    {RESPONSE_LENGTHS.map((length) => (
                      <Button
                        key={length.value}
                        variant={currentLength === length.value ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleCommunicationUpdate('response_length_preference', length.value)}
                        disabled={loading || saving}
                        className="flex-1"
                      >
                        {length.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <Separator />

            {/* Tech Preferences Section */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <Code2 className="w-4 h-4 text-primary" />
                <h3 className="font-semibold">Tech Preferences</h3>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Preferred Frameworks</Label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {(profile?.preferred_frameworks || []).map((fw) => (
                      <Badge 
                        key={fw} 
                        variant="secondary"
                        className="gap-1 pr-1"
                      >
                        {fw}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-4 w-4 p-0 hover:bg-destructive/20"
                          onClick={() => handleRemoveFramework(fw)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add framework..."
                      value={newFramework}
                      onChange={(e) => setNewFramework(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddFramework(newFramework)}
                      className="flex-1"
                    />
                    <Button 
                      size="sm" 
                      onClick={() => handleAddFramework(newFramework)}
                      disabled={!newFramework.trim()}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {POPULAR_FRAMEWORKS.filter(
                      fw => !(profile?.preferred_frameworks || []).includes(fw)
                    ).slice(0, 5).map((fw) => (
                      <Button
                        key={fw}
                        variant="ghost"
                        size="sm"
                        className="h-6 text-xs"
                        onClick={() => handleAddFramework(fw)}
                      >
                        + {fw}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>UI Libraries</Label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {(profile?.preferred_ui_libraries || []).map((lib) => (
                      <Badge 
                        key={lib} 
                        variant="secondary"
                        className="gap-1 pr-1"
                      >
                        {lib}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-4 w-4 p-0 hover:bg-destructive/20"
                          onClick={() => handleRemoveUiLibrary(lib)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add UI library..."
                      value={newUiLibrary}
                      onChange={(e) => setNewUiLibrary(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddUiLibrary(newUiLibrary)}
                      className="flex-1"
                    />
                    <Button 
                      size="sm" 
                      onClick={() => handleAddUiLibrary(newUiLibrary)}
                      disabled={!newUiLibrary.trim()}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {POPULAR_UI_LIBRARIES.filter(
                      lib => !(profile?.preferred_ui_libraries || []).includes(lib)
                    ).slice(0, 4).map((lib) => (
                      <Button
                        key={lib}
                        variant="ghost"
                        size="sm"
                        className="h-6 text-xs"
                        onClick={() => handleAddUiLibrary(lib)}
                      >
                        + {lib}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <Separator />

            {/* Design Preferences Section */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <Palette className="w-4 h-4 text-primary" />
                <h3 className="font-semibold">Design Preferences</h3>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Color Scheme</Label>
                  <div className="flex gap-2">
                    {COLOR_SCHEMES.map((scheme) => (
                      <Button
                        key={scheme.value}
                        variant={currentDesignPrefs.colorScheme === scheme.value ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleDesignUpdate('colorScheme', scheme.value)}
                        disabled={loading || saving}
                        className="flex-1 gap-2"
                      >
                        <div className={cn("w-4 h-4 rounded-full border", scheme.color)} />
                        {scheme.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Design Style</Label>
                  <div className="flex flex-wrap gap-2">
                    {DESIGN_STYLES.map((style) => (
                      <Button
                        key={style}
                        variant={currentDesignPrefs.style === style ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleDesignUpdate('style', style)}
                        disabled={loading || saving}
                      >
                        {style}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Dark Mode Default</Label>
                    <p className="text-xs text-muted-foreground">
                      Generate dark mode designs by default
                    </p>
                  </div>
                  <Switch
                    checked={currentDesignPrefs.darkMode !== false}
                    onCheckedChange={(checked) => handleDesignUpdate('darkMode', checked)}
                    disabled={loading || saving}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Include Animations</Label>
                    <p className="text-xs text-muted-foreground">
                      Add micro-interactions and animations
                    </p>
                  </div>
                  <Switch
                    checked={currentDesignPrefs.animations !== false}
                    onCheckedChange={(checked) => handleDesignUpdate('animations', checked)}
                    disabled={loading || saving}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Glassmorphism Effects</Label>
                    <p className="text-xs text-muted-foreground">
                      Use blur and glass-like effects
                    </p>
                  </div>
                  <Switch
                    checked={currentDesignPrefs.glassmorphism !== false}
                    onCheckedChange={(checked) => handleDesignUpdate('glassmorphism', checked)}
                    disabled={loading || saving}
                  />
                </div>
              </div>
            </section>

            {/* Profile Stats */}
            {profile && (
              <>
                <Separator />
                <section>
                  <h3 className="font-semibold mb-4">Your AI Profile</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-muted-foreground">Interactions</p>
                      <p className="text-2xl font-bold">{profile.interaction_count || 0}</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-muted-foreground">Completions</p>
                      <p className="text-2xl font-bold">{profile.successful_completions || 0}</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-muted-foreground">Skill Score</p>
                      <p className="text-2xl font-bold">{profile.current_skill_score || 0}/100</p>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-muted-foreground">Growth Rate</p>
                      <p className="text-2xl font-bold">+{profile.growth_velocity || 0}</p>
                    </div>
                  </div>
                  
                  {profile.last_topics && profile.last_topics.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm text-muted-foreground mb-2">Recent Topics</p>
                      <div className="flex flex-wrap gap-1">
                        {profile.last_topics.slice(0, 6).map((topic, i) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {topic}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
