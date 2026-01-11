import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Palette, 
  Sparkles, 
  Wand2, 
  Check, 
  RotateCcw, 
  Search,
  Flame,
  Star,
  Trash2,
  Plus
} from "lucide-react";
import { Theme, ThemeColors, trendingThemes, themeCategories, getThemeById } from "@/data/themes";
import { StyleSuggestions } from "./StyleSuggestions";
import { ThemePreviewPanel } from "./ThemePreviewPanel";
import { CustomThemeBuilder } from "@/components/dashboard/CustomThemeBuilder";
import { stackTransformations, ThemeTransformation } from "@/utils/themeTransformations";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface EnhancedThemeEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectPreview?: string;
}

export function EnhancedThemeEditor({ open, onOpenChange, projectPreview }: EnhancedThemeEditorProps) {
  const { customTheme, setCustomTheme, applyThemeColors } = useTheme();
  const { user, updateProfile } = useAuth();
  
  const [activeTab, setActiveTab] = useState("suggestions");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [userThemes, setUserThemes] = useState<Theme[]>([]);
  
  // Theme state
  const [baseTheme, setBaseTheme] = useState<Theme | null>(null);
  const [selectedTransforms, setSelectedTransforms] = useState<string[]>([]);
  const [hoveredTransform, setHoveredTransform] = useState<ThemeTransformation | null>(null);

  // Load user themes
  useEffect(() => {
    if (user && open) {
      loadUserThemes();
    }
  }, [user, open]);

  // Set initial theme from current customTheme
  useEffect(() => {
    if (open && customTheme) {
      const theme = getThemeById(customTheme) || userThemes.find(t => t.id === customTheme);
      if (theme) {
        setBaseTheme(theme);
      }
    }
  }, [customTheme, open, userThemes]);

  const loadUserThemes = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from("user_custom_themes")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const themes: Theme[] = (data || []).map(t => ({
        id: `custom:${t.id}`,
        name: t.name,
        description: t.description || "",
        category: t.category || "Custom",
        colors: t.colors as unknown as ThemeColors
      }));

      setUserThemes(themes);
    } catch (err) {
      console.error("Error loading user themes:", err);
    }
  };

  // Compute preview colors based on base theme + transformations
  const previewColors = useMemo(() => {
    if (!baseTheme) return null;
    
    const colors = baseTheme.colors;
    
    // Apply hovered transform for preview
    if (hoveredTransform && !selectedTransforms.includes(hoveredTransform.id)) {
      return stackTransformations(colors, [...selectedTransforms, hoveredTransform.id]);
    }
    
    // Apply selected transforms
    if (selectedTransforms.length > 0) {
      return stackTransformations(colors, selectedTransforms);
    }
    
    return colors;
  }, [baseTheme, selectedTransforms, hoveredTransform]);

  // Apply preview to app in real-time
  useEffect(() => {
    if (previewColors) {
      applyThemeColors(previewColors);
    }
  }, [previewColors, applyThemeColors]);

  const allThemes = [...userThemes, ...trendingThemes];

  const filteredThemes = allThemes.filter(theme => {
    const matchesCategory = selectedCategory === "All" || theme.category === selectedCategory;
    const matchesSearch = theme.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         theme.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleSelectBaseTheme = (theme: Theme) => {
    setBaseTheme(theme);
    setSelectedTransforms([]);
  };

  const handleToggleTransform = (transformId: string) => {
    setSelectedTransforms(prev => 
      prev.includes(transformId) 
        ? prev.filter(id => id !== transformId)
        : [...prev, transformId]
    );
  };

  const handleResetTransforms = () => {
    setSelectedTransforms([]);
  };

  const handleApplyTheme = async () => {
    if (!baseTheme || !previewColors) return;

    try {
      // If transforms were applied, save as new custom theme
      if (selectedTransforms.length > 0 && user) {
        const colorsJson = {
          primary: previewColors.primary,
          secondary: previewColors.secondary,
          accent: previewColors.accent,
          background: previewColors.background
        };
        
        const transformNames = selectedTransforms.join(" + ");
        const newName = `${baseTheme.name} (${transformNames})`;
        
        const { data, error } = await supabase
          .from("user_custom_themes")
          .insert([{
            user_id: user.id,
            name: newName,
            description: `Based on ${baseTheme.name} with ${transformNames} style`,
            colors: colorsJson,
            category: "Custom"
          }])
          .select()
          .single();

        if (error) throw error;

        const newThemeId = `custom:${data.id}`;
        await setCustomTheme(newThemeId);
        await updateProfile({ theme: newThemeId });
        
        toast.success(`Created and applied "${newName}"!`);
      } else {
        await setCustomTheme(baseTheme.id);
        await updateProfile({ theme: baseTheme.id });
        toast.success(`Applied "${baseTheme.name}" theme!`);
      }

      onOpenChange(false);
    } catch (err) {
      console.error("Error applying theme:", err);
      toast.error("Failed to apply theme");
    }
  };

  const handleDeleteCustomTheme = async (themeId: string) => {
    const customId = themeId.replace("custom:", "");
    
    try {
      const { error } = await supabase
        .from("user_custom_themes")
        .delete()
        .eq("id", customId);

      if (error) throw error;

      setUserThemes(prev => prev.filter(t => t.id !== themeId));
      
      if (baseTheme?.id === themeId) {
        setBaseTheme(null);
      }

      toast.success("Theme deleted");
    } catch (err) {
      console.error("Error deleting theme:", err);
      toast.error("Failed to delete theme");
    }
  };

  const handleThemeCreated = (theme: Theme) => {
    setUserThemes(prev => [theme, ...prev]);
    setBaseTheme(theme);
    setActiveTab("suggestions");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            Theme Editor
            <Badge variant="secondary" className="ml-2">
              <Wand2 className="w-3 h-3 mr-1" />
              AI Style Suggestions
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
          <div className="px-6 pt-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="suggestions" className="gap-1.5">
                <Sparkles className="h-4 w-4" />
                Style Magic
              </TabsTrigger>
              <TabsTrigger value="browse">Browse Themes</TabsTrigger>
              <TabsTrigger value="create" className="gap-1.5">
                <Plus className="h-4 w-4" />
                Create
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Style Suggestions Tab */}
          <TabsContent value="suggestions" className="mt-0 flex-1">
            <div className="flex h-[500px]">
              {/* Left - Base Theme Selection */}
              <div className="w-48 border-r p-4 flex flex-col">
                <h4 className="font-medium text-sm mb-3">Base Theme</h4>
                <ScrollArea className="flex-1">
                  <div className="space-y-2 pr-2">
                    {allThemes.slice(0, 12).map(theme => (
                      <button
                        key={theme.id}
                        onClick={() => handleSelectBaseTheme(theme)}
                        className={cn(
                          "w-full p-2 rounded-lg text-left transition-all",
                          baseTheme?.id === theme.id 
                            ? "bg-primary/10 ring-1 ring-primary" 
                            : "hover:bg-muted"
                        )}
                      >
                        <div className="flex gap-0.5 mb-1">
                          {Object.values(theme.colors).map((color, i) => (
                            <div
                              key={i}
                              className="h-3 flex-1 rounded-sm"
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                        <p className="text-xs font-medium truncate">{theme.name}</p>
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              {/* Middle - Style Suggestions */}
              <div className="flex-1 p-4 border-r">
                <StyleSuggestions
                  selectedTransforms={selectedTransforms}
                  onToggleTransform={handleToggleTransform}
                  onHoverTransform={setHoveredTransform}
                />
              </div>

              {/* Right - Preview */}
              <div className="w-72 p-4 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium text-sm flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    Live Preview
                  </h3>
                  {selectedTransforms.length > 0 && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 text-xs"
                      onClick={handleResetTransforms}
                    >
                      <RotateCcw className="h-3 w-3 mr-1" />
                      Reset
                    </Button>
                  )}
                </div>

                <ThemePreviewPanel 
                  colors={previewColors}
                  themeName={baseTheme?.name}
                  className="flex-1 min-h-0"
                />

                {baseTheme && (
                  <div className="mt-4 space-y-2">
                    <div className="text-sm">
                      <span className="font-medium">{baseTheme.name}</span>
                      {selectedTransforms.length > 0 && (
                        <span className="text-muted-foreground"> + {selectedTransforms.length} styles</span>
                      )}
                    </div>
                    <Button onClick={handleApplyTheme} className="w-full">
                      <Check className="h-4 w-4 mr-2" />
                      Apply Theme
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Browse Themes Tab */}
          <TabsContent value="browse" className="mt-0 flex-1">
            <div className="flex h-[500px]">
              <div className="flex-1 flex flex-col border-r">
                {/* Filters */}
                <div className="p-4 space-y-3 border-b">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search themes..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {themeCategories.map(category => (
                      <Button
                        key={category}
                        variant={selectedCategory === category ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedCategory(category)}
                        className="text-xs"
                      >
                        {category}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Theme Grid */}
                <ScrollArea className="flex-1 p-4">
                  <div className="grid grid-cols-3 gap-3">
                    {filteredThemes.map(theme => {
                      const isSelected = baseTheme?.id === theme.id;
                      const isCustom = theme.id.startsWith("custom:");

                      return (
                        <div
                          key={theme.id}
                          className={cn(
                            "relative group rounded-lg border-2 p-3 cursor-pointer transition-all",
                            isSelected 
                              ? "border-primary bg-primary/5" 
                              : "border-transparent hover:border-primary/30"
                          )}
                          onClick={() => handleSelectBaseTheme(theme)}
                        >
                          <div className="flex gap-1 mb-2">
                            {Object.values(theme.colors).map((color, i) => (
                              <div
                                key={i}
                                className="h-5 flex-1 rounded"
                                style={{ backgroundColor: color }}
                              />
                            ))}
                          </div>
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium text-xs">{theme.name}</p>
                              <p className="text-[10px] text-muted-foreground truncate">{theme.description}</p>
                            </div>
                            {isSelected && <Check className="h-4 w-4 text-primary shrink-0" />}
                          </div>
                          <div className="flex gap-1 mt-1">
                            {theme.isHot && (
                              <Badge variant="destructive" className="text-[9px] px-1 py-0">
                                <Flame className="h-2 w-2 mr-0.5" />Hot
                              </Badge>
                            )}
                            {theme.isNew && (
                              <Badge variant="secondary" className="text-[9px] px-1 py-0">
                                <Star className="h-2 w-2 mr-0.5" />New
                              </Badge>
                            )}
                            {isCustom && (
                              <Badge variant="outline" className="text-[9px] px-1 py-0">Custom</Badge>
                            )}
                          </div>
                          {isCustom && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="absolute top-1 right-1 h-5 w-5 opacity-0 group-hover:opacity-100"
                              onClick={(e) => { e.stopPropagation(); handleDeleteCustomTheme(theme.id); }}
                            >
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              </div>

              {/* Preview */}
              <div className="w-72 p-4 flex flex-col">
                <h3 className="font-medium text-sm mb-3 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Preview
                </h3>
                <ThemePreviewPanel 
                  colors={baseTheme?.colors || null}
                  themeName={baseTheme?.name}
                  className="flex-1 min-h-0"
                />
                {baseTheme && (
                  <Button onClick={handleApplyTheme} className="w-full mt-4">
                    <Check className="h-4 w-4 mr-2" />
                    Apply Theme
                  </Button>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Create Theme Tab */}
          <TabsContent value="create" className="mt-0 p-6">
            <CustomThemeBuilder
              onThemeCreated={handleThemeCreated}
              onApplyTheme={(theme) => {
                applyThemeColors(theme.colors);
                setBaseTheme(theme);
              }}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
