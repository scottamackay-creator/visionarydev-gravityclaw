import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Palette,
  Sparkles,
  TrendingUp,
  Search,
  Check,
  Moon,
  Sun,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Theme {
  id: string;
  name: string;
  description: string;
  category: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
  };
  trending?: boolean;
  new?: boolean;
}

const trendingThemes: Theme[] = [
  // Dark & Modern
  { id: "midnight-noir", name: "Midnight Noir", description: "Deep blacks with electric accents", category: "Dark", colors: { primary: "#8B5CF6", secondary: "#EC4899", accent: "#22D3EE", background: "#0A0A0A" }, trending: true },
  { id: "cyber-punk", name: "Cyber Punk", description: "Neon-drenched futurism", category: "Dark", colors: { primary: "#F43F5E", secondary: "#A855F7", accent: "#22D3EE", background: "#0F0F23" }, trending: true },
  { id: "deep-ocean", name: "Deep Ocean", description: "Mysterious underwater vibes", category: "Dark", colors: { primary: "#0EA5E9", secondary: "#6366F1", accent: "#2DD4BF", background: "#0C1222" }, new: true },
  { id: "aurora-dark", name: "Aurora Dark", description: "Northern lights on dark canvas", category: "Dark", colors: { primary: "#10B981", secondary: "#8B5CF6", accent: "#F59E0B", background: "#111111" } },
  { id: "carbon", name: "Carbon Fiber", description: "Sleek metallic darkness", category: "Dark", colors: { primary: "#64748B", secondary: "#3B82F6", accent: "#F97316", background: "#18181B" } },
  
  // Light & Clean
  { id: "cloud-soft", name: "Cloud Soft", description: "Airy and light minimalism", category: "Light", colors: { primary: "#6366F1", secondary: "#EC4899", accent: "#F59E0B", background: "#FAFAFA" }, trending: true },
  { id: "fresh-mint", name: "Fresh Mint", description: "Clean and refreshing greens", category: "Light", colors: { primary: "#10B981", secondary: "#06B6D4", accent: "#8B5CF6", background: "#F0FDF4" }, new: true },
  { id: "rose-garden", name: "Rose Garden", description: "Elegant pink tones", category: "Light", colors: { primary: "#EC4899", secondary: "#F43F5E", accent: "#A855F7", background: "#FDF2F8" } },
  { id: "ocean-breeze", name: "Ocean Breeze", description: "Calm coastal colors", category: "Light", colors: { primary: "#0EA5E9", secondary: "#06B6D4", accent: "#10B981", background: "#F0F9FF" } },
  { id: "vanilla-cream", name: "Vanilla Cream", description: "Warm and inviting", category: "Light", colors: { primary: "#D97706", secondary: "#EA580C", accent: "#DC2626", background: "#FFFBEB" } },
  
  // Vibrant & Bold
  { id: "sunset-fire", name: "Sunset Fire", description: "Warm gradient explosion", category: "Vibrant", colors: { primary: "#F97316", secondary: "#EF4444", accent: "#FBBF24", background: "#1C1917" }, trending: true },
  { id: "electric-dreams", name: "Electric Dreams", description: "High-voltage energy", category: "Vibrant", colors: { primary: "#A855F7", secondary: "#EC4899", accent: "#22D3EE", background: "#1E1B4B" } },
  { id: "tropical-punch", name: "Tropical Punch", description: "Bold island vibes", category: "Vibrant", colors: { primary: "#F43F5E", secondary: "#FB923C", accent: "#FBBF24", background: "#FFF7ED" }, new: true },
  { id: "neon-night", name: "Neon Night", description: "Tokyo street aesthetic", category: "Vibrant", colors: { primary: "#22D3EE", secondary: "#A855F7", accent: "#F43F5E", background: "#0F172A" } },
  { id: "candy-pop", name: "Candy Pop", description: "Playful and fun", category: "Vibrant", colors: { primary: "#EC4899", secondary: "#8B5CF6", accent: "#06B6D4", background: "#FFFFFF" } },
  
  // Professional
  { id: "corporate-blue", name: "Corporate Blue", description: "Trust and reliability", category: "Professional", colors: { primary: "#2563EB", secondary: "#1D4ED8", accent: "#0EA5E9", background: "#F8FAFC" } },
  { id: "slate-modern", name: "Slate Modern", description: "Contemporary business", category: "Professional", colors: { primary: "#475569", secondary: "#64748B", accent: "#3B82F6", background: "#F1F5F9" }, trending: true },
  { id: "forest-exec", name: "Forest Executive", description: "Nature meets business", category: "Professional", colors: { primary: "#059669", secondary: "#047857", accent: "#10B981", background: "#ECFDF5" } },
  { id: "royal-purple", name: "Royal Purple", description: "Premium and luxurious", category: "Professional", colors: { primary: "#7C3AED", secondary: "#6D28D9", accent: "#A855F7", background: "#FAF5FF" }, new: true },
  { id: "charcoal-gold", name: "Charcoal Gold", description: "Elegant sophistication", category: "Professional", colors: { primary: "#D97706", secondary: "#B45309", accent: "#FBBF24", background: "#1C1917" } },
  
  // Creative
  { id: "retro-wave", name: "Retro Wave", description: "80s synthwave nostalgia", category: "Creative", colors: { primary: "#F472B6", secondary: "#8B5CF6", accent: "#22D3EE", background: "#1E1B4B" }, trending: true },
  { id: "brutalist", name: "Brutalist", description: "Raw and bold design", category: "Creative", colors: { primary: "#000000", secondary: "#EF4444", accent: "#FBBF24", background: "#FFFFFF" } },
  { id: "pastel-dream", name: "Pastel Dream", description: "Soft and dreamy", category: "Creative", colors: { primary: "#C4B5FD", secondary: "#FBCFE8", accent: "#A5F3FC", background: "#FEFCE8" }, new: true },
  { id: "mono-minimal", name: "Mono Minimal", description: "Pure black and white", category: "Creative", colors: { primary: "#18181B", secondary: "#3F3F46", accent: "#71717A", background: "#FAFAFA" } },
  { id: "graffiti", name: "Graffiti", description: "Street art inspired", category: "Creative", colors: { primary: "#EF4444", secondary: "#FBBF24", accent: "#22C55E", background: "#18181B" } },
  
  // Nature
  { id: "forest-mist", name: "Forest Mist", description: "Serene woodland", category: "Nature", colors: { primary: "#22C55E", secondary: "#16A34A", accent: "#84CC16", background: "#F0FDF4" } },
  { id: "desert-sand", name: "Desert Sand", description: "Warm earth tones", category: "Nature", colors: { primary: "#D97706", secondary: "#B45309", accent: "#78716C", background: "#FEF3C7" }, trending: true },
  { id: "arctic-ice", name: "Arctic Ice", description: "Cool and crisp", category: "Nature", colors: { primary: "#0EA5E9", secondary: "#38BDF8", accent: "#E0F2FE", background: "#F0F9FF" } },
  { id: "volcanic", name: "Volcanic", description: "Fiery intensity", category: "Nature", colors: { primary: "#DC2626", secondary: "#F97316", accent: "#FBBF24", background: "#1C1917" }, new: true },
  { id: "lavender-field", name: "Lavender Field", description: "Calming purple hues", category: "Nature", colors: { primary: "#A855F7", secondary: "#C084FC", accent: "#E9D5FF", background: "#FAF5FF" } },
];

const categories = ["All", "Dark", "Light", "Vibrant", "Professional", "Creative", "Nature"];

export function ThemeGallery() {
  const [open, setOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null);

  const filteredThemes = trendingThemes.filter(theme => {
    const matchesCategory = selectedCategory === "All" || theme.category === selectedCategory;
    const matchesSearch = theme.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         theme.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleApplyTheme = (theme: Theme) => {
    setSelectedTheme(theme.id);
    toast.success(`Theme "${theme.name}" applied!`, {
      description: "Your new theme will be used for new projects."
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Card className="border-border/50 hover:border-primary/50 transition-colors cursor-pointer group">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg group-hover:text-primary transition-colors">
              <Palette className="w-5 h-5 text-primary" />
              Themes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Browse 30 trending design themes
            </p>
            <div className="flex gap-1">
              {trendingThemes.slice(0, 5).map((theme) => (
                <div
                  key={theme.id}
                  className="w-6 h-6 rounded-full border-2 border-background shadow-sm"
                  style={{ background: `linear-gradient(135deg, ${theme.colors.primary}, ${theme.colors.secondary})` }}
                />
              ))}
              <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs text-muted-foreground">
                +25
              </div>
            </div>
          </CardContent>
        </Card>
      </DialogTrigger>

      <DialogContent className="max-w-4xl max-h-[85vh] p-0 flex flex-col">
        <DialogHeader className="px-6 py-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Palette className="w-5 h-5 text-primary" />
            Trending Themes
            <Badge variant="secondary" className="ml-2">
              <TrendingUp className="w-3 h-3 mr-1" />
              30 Themes
            </Badge>
          </DialogTitle>
        </DialogHeader>

        {/* Filters */}
        <div className="px-6 py-3 border-b border-border bg-muted/30 space-y-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search themes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 flex-1"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                className="h-7 text-xs"
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </Button>
            ))}
          </div>
        </div>

        {/* Theme Grid */}
        <ScrollArea className="flex-1 px-6 py-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredThemes.map((theme) => (
              <div
                key={theme.id}
                className={cn(
                  "group relative rounded-lg border overflow-hidden cursor-pointer transition-all",
                  selectedTheme === theme.id
                    ? "ring-2 ring-primary border-primary"
                    : "border-border hover:border-primary/50"
                )}
                onClick={() => handleApplyTheme(theme)}
              >
                {/* Theme Preview */}
                <div 
                  className="aspect-[4/3] relative"
                  style={{ background: theme.colors.background }}
                >
                  {/* Mock UI Elements */}
                  <div className="absolute inset-3 flex flex-col gap-2">
                    <div 
                      className="h-2 w-12 rounded-full"
                      style={{ background: theme.colors.primary }}
                    />
                    <div 
                      className="h-1.5 w-20 rounded-full opacity-50"
                      style={{ background: theme.colors.secondary }}
                    />
                    <div className="flex-1" />
                    <div className="flex gap-1">
                      <div 
                        className="h-5 w-12 rounded"
                        style={{ background: theme.colors.primary }}
                      />
                      <div 
                        className="h-5 w-8 rounded border"
                        style={{ borderColor: theme.colors.accent }}
                      />
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="absolute top-2 right-2 flex gap-1">
                    {theme.trending && (
                      <Badge className="h-5 text-[10px] bg-amber-500 text-white">
                        <TrendingUp className="w-3 h-3 mr-0.5" />
                        Hot
                      </Badge>
                    )}
                    {theme.new && (
                      <Badge className="h-5 text-[10px] bg-green-500 text-white">
                        <Sparkles className="w-3 h-3 mr-0.5" />
                        New
                      </Badge>
                    )}
                  </div>

                  {/* Selected Check */}
                  {selectedTheme === theme.id && (
                    <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                        <Check className="w-5 h-5 text-primary-foreground" />
                      </div>
                    </div>
                  )}

                  {/* Dark/Light Indicator */}
                  <div className="absolute bottom-2 left-2">
                    {theme.category === "Dark" ? (
                      <Moon className="w-3 h-3 text-white/50" />
                    ) : theme.category === "Light" ? (
                      <Sun className="w-3 h-3 text-black/30" />
                    ) : (
                      <Zap className="w-3 h-3 text-amber-400/70" />
                    )}
                  </div>
                </div>

                {/* Theme Info */}
                <div className="p-2 bg-background border-t border-border">
                  <h4 className="text-xs font-medium truncate">{theme.name}</h4>
                  <p className="text-[10px] text-muted-foreground truncate">{theme.description}</p>
                </div>

                {/* Color Swatches */}
                <div className="absolute bottom-10 right-2 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  {Object.values(theme.colors).slice(0, 3).map((color, i) => (
                    <div
                      key={i}
                      className="w-3 h-3 rounded-full border border-white/20 shadow-sm"
                      style={{ background: color }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-border bg-muted/30 flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            {filteredThemes.length} themes available
          </p>
          <Button size="sm" onClick={() => setOpen(false)}>
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
