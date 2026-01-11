import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Palette, 
  Sparkles, 
  Search, 
  Check, 
  Flame, 
  Star,
  Plus,
  Trash2
} from "lucide-react";
import { Theme, ThemeColors, trendingThemes, themeCategories, getThemeById } from "@/data/themes";
import { ThemeMiniPreview } from "./ThemeMiniPreview";
import { CustomThemeBuilder } from "./CustomThemeBuilder";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function ThemeGallery() {
  const { customTheme, setCustomTheme, applyThemeColors } = useTheme();
  const { user, updateProfile } = useAuth();
  const [open, setOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [hoveredTheme, setHoveredTheme] = useState<Theme | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<Theme | null>(null);
  const [userThemes, setUserThemes] = useState<Theme[]>([]);
  const [activeTab, setActiveTab] = useState("browse");

  // Load user's custom themes
  useEffect(() => {
    if (user && open) {
      loadUserThemes();
    }
  }, [user, open]);

  // Set initial selected theme based on current customTheme
  useEffect(() => {
    if (customTheme && open) {
      const theme = getThemeById(customTheme) || userThemes.find(t => t.id === customTheme);
      if (theme) {
        setSelectedTheme(theme);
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

  const allThemes = [...userThemes, ...trendingThemes];

  const filteredThemes = allThemes.filter(theme => {
    const matchesCategory = selectedCategory === "All" || theme.category === selectedCategory;
    const matchesSearch = theme.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         theme.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleSelectTheme = (theme: Theme) => {
    setSelectedTheme(theme);
    // Preview the theme
    applyThemeColors(theme.colors);
  };

  const handleApplyTheme = async () => {
    if (!selectedTheme) return;

    try {
      await setCustomTheme(selectedTheme.id);
      
      if (user) {
        await updateProfile({ theme: selectedTheme.id });
      }

      toast.success(`Applied "${selectedTheme.name}" theme!`);
      setOpen(false);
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
      
      if (selectedTheme?.id === themeId) {
        setSelectedTheme(null);
      }
      
      if (customTheme === themeId) {
        setCustomTheme(null);
      }

      toast.success("Theme deleted");
    } catch (err) {
      console.error("Error deleting theme:", err);
      toast.error("Failed to delete theme");
    }
  };

  const handleThemeCreated = (theme: Theme) => {
    setUserThemes(prev => [theme, ...prev]);
    setActiveTab("browse");
    setSelectedCategory("Custom");
  };

  const handleBuilderApply = (theme: Theme) => {
    applyThemeColors(theme.colors);
    setSelectedTheme(theme);
  };

  const previewTheme = hoveredTheme || selectedTheme;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 border-primary/20 hover:border-primary/40 group">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 group-hover:from-purple-500/30 group-hover:to-pink-500/30 transition-colors">
                <Palette className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Theme Gallery</h3>
                <p className="text-xs text-muted-foreground">Customize your workspace</p>
              </div>
              <Sparkles className="h-4 w-4 text-purple-400 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </CardContent>
        </Card>
      </DialogTrigger>

      <DialogContent className="max-w-4xl max-h-[85vh] p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            Theme Gallery
            <Badge variant="secondary" className="ml-2">{allThemes.length} themes</Badge>
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
          <div className="px-6 pt-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="browse">Browse Themes</TabsTrigger>
              <TabsTrigger value="create">
                <Plus className="h-4 w-4 mr-1" />
                Create Theme
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="browse" className="mt-0 flex-1">
            <div className="flex h-[550px]">
              {/* Left Panel - Theme Grid */}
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
                  <div className="grid grid-cols-2 gap-3">
                    {filteredThemes.map(theme => {
                      const isSelected = selectedTheme?.id === theme.id;
                      const isCustom = theme.id.startsWith("custom:");

                      return (
                        <div
                          key={theme.id}
                          className={`relative group rounded-lg border-2 p-3 cursor-pointer transition-all duration-200 hover:shadow-md ${
                            isSelected 
                              ? "border-primary bg-primary/5" 
                              : "border-transparent hover:border-primary/30"
                          }`}
                          onClick={() => handleSelectTheme(theme)}
                          onMouseEnter={() => setHoveredTheme(theme)}
                          onMouseLeave={() => setHoveredTheme(null)}
                        >
                          {/* Color Preview */}
                          <div className="flex gap-1 mb-2">
                            {Object.values(theme.colors).map((color, i) => (
                              <div
                                key={i}
                                className="h-6 flex-1 rounded"
                                style={{ backgroundColor: color }}
                              />
                            ))}
                          </div>

                          {/* Theme Info */}
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium text-sm">{theme.name}</p>
                              <p className="text-xs text-muted-foreground truncate">{theme.description}</p>
                            </div>
                            {isSelected && (
                              <Check className="h-4 w-4 text-primary shrink-0" />
                            )}
                          </div>

                          {/* Badges */}
                          <div className="flex gap-1 mt-2">
                            {theme.isHot && (
                              <Badge variant="destructive" className="text-[10px] px-1 py-0">
                                <Flame className="h-2.5 w-2.5 mr-0.5" />
                                Hot
                              </Badge>
                            )}
                            {theme.isNew && (
                              <Badge variant="secondary" className="text-[10px] px-1 py-0">
                                <Star className="h-2.5 w-2.5 mr-0.5" />
                                New
                              </Badge>
                            )}
                            {isCustom && (
                              <Badge variant="outline" className="text-[10px] px-1 py-0">
                                Custom
                              </Badge>
                            )}
                          </div>

                          {/* Delete button for custom themes */}
                          {isCustom && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteCustomTheme(theme.id);
                              }}
                            >
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {filteredThemes.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <Palette className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No themes found</p>
                    </div>
                  )}
                </ScrollArea>
              </div>

              {/* Right Panel - Preview */}
              <div className="w-72 p-4 flex flex-col">
                <h3 className="font-medium mb-3 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Live Preview
                </h3>

                <ThemeMiniPreview theme={previewTheme} className="flex-1 min-h-0" />

                {previewTheme && (
                  <div className="mt-4 space-y-3">
                    <div>
                      <h4 className="font-medium">{previewTheme.name}</h4>
                      <p className="text-sm text-muted-foreground">{previewTheme.description}</p>
                      <Badge variant="outline" className="mt-1 text-xs">{previewTheme.category}</Badge>
                    </div>
                    
                    <Button
                      onClick={handleApplyTheme}
                      className="w-full"
                      disabled={!selectedTheme}
                    >
                      <Check className="h-4 w-4 mr-2" />
                      Apply Theme
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="create" className="mt-0 p-6">
            <CustomThemeBuilder
              onThemeCreated={handleThemeCreated}
              onApplyTheme={handleBuilderApply}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
