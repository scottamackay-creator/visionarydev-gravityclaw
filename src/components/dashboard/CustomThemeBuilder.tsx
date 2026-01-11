import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ThemeMiniPreview } from "./ThemeMiniPreview";
import { Theme, ThemeColors, trendingThemes, themeCategories } from "@/data/themes";
import { Palette, Save, Sparkles, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface CustomThemeBuilderProps {
  onThemeCreated?: (theme: Theme) => void;
  onApplyTheme?: (theme: Theme) => void;
}

export function CustomThemeBuilder({ onThemeCreated, onApplyTheme }: CustomThemeBuilderProps) {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Custom");
  const [colors, setColors] = useState<ThemeColors>({
    primary: "#8B5CF6",
    secondary: "#EC4899",
    accent: "#22D3EE",
    background: "#0A0A0A"
  });
  const [isSaving, setIsSaving] = useState(false);

  const previewTheme: Theme = {
    id: "custom-preview",
    name: name || "Custom Theme",
    description: "Your custom theme",
    category,
    colors
  };

  const handleColorChange = (key: keyof ThemeColors, value: string) => {
    setColors(prev => ({ ...prev, [key]: value }));
  };

  const handleStartFromTheme = (theme: Theme) => {
    setColors({ ...theme.colors });
    setName(`${theme.name} Custom`);
    setCategory(theme.category);
  };

  const handleReset = () => {
    setColors({
      primary: "#8B5CF6",
      secondary: "#EC4899",
      accent: "#22D3EE",
      background: "#0A0A0A"
    });
    setName("");
    setCategory("Custom");
  };

  const handleSave = async () => {
    if (!user) {
      toast.error("Please sign in to save custom themes");
      return;
    }

    if (!name.trim()) {
      toast.error("Please enter a theme name");
      return;
    }

    setIsSaving(true);
    try {
      const colorsJson = {
        primary: colors.primary,
        secondary: colors.secondary,
        accent: colors.accent,
        background: colors.background
      };
      
      const { data, error } = await supabase
        .from("user_custom_themes")
        .insert([{
          user_id: user.id,
          name: name.trim(),
          description: `Custom ${category} theme`,
          colors: colorsJson,
          category
        }])
        .select()
        .single();

      if (error) throw error;

      const colorsData = data.colors as unknown as ThemeColors;
      const newTheme: Theme = {
        id: `custom:${data.id}`,
        name: data.name,
        description: data.description || "",
        category: data.category || "Custom",
        colors: colorsData
      };

      toast.success("Theme saved successfully!");
      onThemeCreated?.(newTheme);
      handleReset();
    } catch (error) {
      console.error("Error saving theme:", error);
      toast.error("Failed to save theme");
    } finally {
      setIsSaving(false);
    }
  };

  const handleApply = () => {
    onApplyTheme?.(previewTheme);
  };

  const colorInputs = [
    { key: "primary" as const, label: "Primary", description: "Main brand color" },
    { key: "secondary" as const, label: "Secondary", description: "Supporting color" },
    { key: "accent" as const, label: "Accent", description: "Highlight color" },
    { key: "background" as const, label: "Background", description: "Base background" }
  ];

  const starterThemes = trendingThemes.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Theme Name & Category */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="theme-name">Theme Name</Label>
          <Input
            id="theme-name"
            placeholder="My Awesome Theme"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-background"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="theme-category">Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {themeCategories.filter(c => c !== "All").map(cat => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Color Pickers and Preview */}
      <div className="grid grid-cols-2 gap-6">
        {/* Color Pickers */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Palette className="h-4 w-4 text-primary" />
            <h4 className="font-medium">Colors</h4>
          </div>
          
          {colorInputs.map(({ key, label, description }) => (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between">
                <Label htmlFor={`color-${key}`} className="text-sm">{label}</Label>
                <span className="text-xs text-muted-foreground font-mono">{colors[key]}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <input
                    id={`color-${key}`}
                    type="color"
                    value={colors[key]}
                    onChange={(e) => handleColorChange(key, e.target.value)}
                    className="w-10 h-10 rounded-md border border-border cursor-pointer"
                    style={{ padding: 0 }}
                  />
                </div>
                <Input
                  value={colors[key]}
                  onChange={(e) => handleColorChange(key, e.target.value)}
                  className="flex-1 font-mono text-sm bg-background"
                  placeholder="#000000"
                />
              </div>
              <p className="text-xs text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>

        {/* Live Preview */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-4 w-4 text-primary" />
            <h4 className="font-medium">Live Preview</h4>
          </div>
          <ThemeMiniPreview theme={previewTheme} className="h-48" />
          
          {/* Quick Actions */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleApply}
              className="flex-1"
            >
              Preview
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Starter Themes */}
      <div className="space-y-3">
        <Label>Start from existing theme</Label>
        <div className="grid grid-cols-3 gap-2">
          {starterThemes.map(theme => (
            <button
              key={theme.id}
              onClick={() => handleStartFromTheme(theme)}
              className="p-2 rounded-md border border-border hover:border-primary/50 transition-colors text-left"
            >
              <div className="flex gap-1 mb-1">
                {Object.values(theme.colors).slice(0, 4).map((color, i) => (
                  <div
                    key={i}
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
              <p className="text-xs font-medium truncate">{theme.name}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Save Button */}
      <Button
        onClick={handleSave}
        disabled={isSaving || !name.trim()}
        className="w-full"
      >
        <Save className="h-4 w-4 mr-2" />
        {isSaving ? "Saving..." : "Save Theme"}
      </Button>
    </div>
  );
}
