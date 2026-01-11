export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
}

export interface Theme {
  id: string;
  name: string;
  description: string;
  category: string;
  colors: ThemeColors;
  isNew?: boolean;
  isHot?: boolean;
}

export const themeCategories = ["All", "Dark", "Light", "Vibrant", "Professional", "Creative", "Custom"] as const;

export const trendingThemes: Theme[] = [
  {
    id: "cyber-punk",
    name: "Cyber Punk",
    description: "Neon-lit digital aesthetic",
    category: "Dark",
    colors: { primary: "#8B5CF6", secondary: "#EC4899", accent: "#22D3EE", background: "#0A0A0A" },
    isHot: true
  },
  {
    id: "midnight-noir",
    name: "Midnight Noir",
    description: "Elegant dark sophistication",
    category: "Dark",
    colors: { primary: "#6366F1", secondary: "#A855F7", accent: "#F472B6", background: "#0F0F0F" },
    isNew: true
  },
  {
    id: "ocean-breeze",
    name: "Ocean Breeze",
    description: "Calm coastal vibes",
    category: "Light",
    colors: { primary: "#0EA5E9", secondary: "#06B6D4", accent: "#14B8A6", background: "#F0FDFA" }
  },
  {
    id: "sunset-glow",
    name: "Sunset Glow",
    description: "Warm golden hour tones",
    category: "Vibrant",
    colors: { primary: "#F97316", secondary: "#EAB308", accent: "#F43F5E", background: "#1A1A1A" },
    isHot: true
  },
  {
    id: "forest-moss",
    name: "Forest Moss",
    description: "Natural earthy greens",
    category: "Professional",
    colors: { primary: "#22C55E", secondary: "#84CC16", accent: "#10B981", background: "#FAFAFA" }
  },
  {
    id: "royal-velvet",
    name: "Royal Velvet",
    description: "Luxurious purple depths",
    category: "Dark",
    colors: { primary: "#A855F7", secondary: "#7C3AED", accent: "#C084FC", background: "#0D0D0D" }
  },
  {
    id: "arctic-frost",
    name: "Arctic Frost",
    description: "Cool icy minimalism",
    category: "Light",
    colors: { primary: "#38BDF8", secondary: "#818CF8", accent: "#E0E7FF", background: "#FFFFFF" }
  },
  {
    id: "cherry-blossom",
    name: "Cherry Blossom",
    description: "Soft pink elegance",
    category: "Creative",
    colors: { primary: "#EC4899", secondary: "#F472B6", accent: "#FB7185", background: "#FDF2F8" },
    isNew: true
  },
  {
    id: "neon-tokyo",
    name: "Neon Tokyo",
    description: "Electric city nights",
    category: "Vibrant",
    colors: { primary: "#22D3EE", secondary: "#F43F5E", accent: "#FACC15", background: "#09090B" },
    isHot: true
  },
  {
    id: "sage-minimalist",
    name: "Sage Minimalist",
    description: "Clean and calming",
    category: "Professional",
    colors: { primary: "#64748B", secondary: "#94A3B8", accent: "#10B981", background: "#F8FAFC" }
  },
  {
    id: "aurora-borealis",
    name: "Aurora Borealis",
    description: "Northern lights magic",
    category: "Vibrant",
    colors: { primary: "#10B981", secondary: "#6366F1", accent: "#F472B6", background: "#0C0C0C" }
  },
  {
    id: "desert-sand",
    name: "Desert Sand",
    description: "Warm neutral tones",
    category: "Light",
    colors: { primary: "#D97706", secondary: "#A3E635", accent: "#F59E0B", background: "#FFFBEB" }
  },
  {
    id: "monochrome-pro",
    name: "Monochrome Pro",
    description: "Classic black and white",
    category: "Professional",
    colors: { primary: "#3F3F46", secondary: "#71717A", accent: "#18181B", background: "#FFFFFF" }
  },
  {
    id: "candy-pop",
    name: "Candy Pop",
    description: "Playful bright colors",
    category: "Creative",
    colors: { primary: "#E879F9", secondary: "#38BDF8", accent: "#4ADE80", background: "#FEFEFE" },
    isNew: true
  },
  {
    id: "deep-space",
    name: "Deep Space",
    description: "Cosmic dark theme",
    category: "Dark",
    colors: { primary: "#8B5CF6", secondary: "#3B82F6", accent: "#EC4899", background: "#030712" }
  },
  {
    id: "retro-wave",
    name: "Retro Wave",
    description: "80s inspired vibes",
    category: "Vibrant",
    colors: { primary: "#F472B6", secondary: "#818CF8", accent: "#22D3EE", background: "#18181B" }
  },
  {
    id: "olive-garden",
    name: "Olive Garden",
    description: "Mediterranean warmth",
    category: "Professional",
    colors: { primary: "#84CC16", secondary: "#A3E635", accent: "#65A30D", background: "#FEFCE8" }
  },
  {
    id: "lavender-dream",
    name: "Lavender Dream",
    description: "Soft purple serenity",
    category: "Light",
    colors: { primary: "#A78BFA", secondary: "#C4B5FD", accent: "#DDD6FE", background: "#FAF5FF" }
  },
  {
    id: "crimson-edge",
    name: "Crimson Edge",
    description: "Bold red statement",
    category: "Dark",
    colors: { primary: "#EF4444", secondary: "#F87171", accent: "#DC2626", background: "#0C0A09" }
  },
  {
    id: "mint-fresh",
    name: "Mint Fresh",
    description: "Clean green energy",
    category: "Light",
    colors: { primary: "#10B981", secondary: "#34D399", accent: "#6EE7B7", background: "#ECFDF5" }
  },
  {
    id: "galaxy-purple",
    name: "Galaxy Purple",
    description: "Cosmic purple dreams",
    category: "Dark",
    colors: { primary: "#7C3AED", secondary: "#8B5CF6", accent: "#A78BFA", background: "#0F0515" }
  },
  {
    id: "coral-reef",
    name: "Coral Reef",
    description: "Tropical ocean colors",
    category: "Vibrant",
    colors: { primary: "#F97316", secondary: "#06B6D4", accent: "#14B8A6", background: "#1E1E1E" }
  },
  {
    id: "slate-modern",
    name: "Slate Modern",
    description: "Contemporary grey tones",
    category: "Professional",
    colors: { primary: "#475569", secondary: "#64748B", accent: "#0EA5E9", background: "#F1F5F9" }
  },
  {
    id: "bubblegum",
    name: "Bubblegum",
    description: "Fun and playful pink",
    category: "Creative",
    colors: { primary: "#F472B6", secondary: "#FB7185", accent: "#FDA4AF", background: "#FFF1F2" }
  },
  {
    id: "matrix-green",
    name: "Matrix Green",
    description: "Digital code aesthetic",
    category: "Dark",
    colors: { primary: "#22C55E", secondary: "#4ADE80", accent: "#86EFAC", background: "#020202" },
    isHot: true
  },
  {
    id: "autumn-leaves",
    name: "Autumn Leaves",
    description: "Fall season warmth",
    category: "Light",
    colors: { primary: "#EA580C", secondary: "#DC2626", accent: "#CA8A04", background: "#FFFBEB" }
  },
  {
    id: "electric-blue",
    name: "Electric Blue",
    description: "High energy blue",
    category: "Vibrant",
    colors: { primary: "#3B82F6", secondary: "#60A5FA", accent: "#38BDF8", background: "#0A0A0A" }
  },
  {
    id: "rose-gold",
    name: "Rose Gold",
    description: "Elegant metallic pink",
    category: "Creative",
    colors: { primary: "#FB7185", secondary: "#FDA4AF", accent: "#FECDD3", background: "#FFF1F2" }
  },
  {
    id: "midnight-blue",
    name: "Midnight Blue",
    description: "Deep ocean depths",
    category: "Dark",
    colors: { primary: "#1E40AF", secondary: "#3B82F6", accent: "#60A5FA", background: "#020617" }
  },
  {
    id: "sunshine",
    name: "Sunshine",
    description: "Bright and cheerful",
    category: "Light",
    colors: { primary: "#EAB308", secondary: "#FACC15", accent: "#FDE047", background: "#FEFCE8" }
  }
];

export function getThemeById(id: string): Theme | undefined {
  return trendingThemes.find(theme => theme.id === id);
}

export function hexToHSL(hex: string): string {
  // Remove # if present
  hex = hex.replace(/^#/, '');
  
  // Parse hex values
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function isDarkTheme(theme: Theme): boolean {
  const bg = theme.colors.background;
  const hex = bg.replace(/^#/, '');
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  
  // Calculate relative luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
}

export function getForegroundColor(background: string): string {
  return isDarkTheme({ colors: { background } } as Theme) ? "#FFFFFF" : "#09090B";
}

export function generateThemeCSS(colors: ThemeColors): Record<string, string> {
  const isDark = isDarkTheme({ colors } as Theme);
  
  return {
    '--primary': hexToHSL(colors.primary),
    '--primary-foreground': isDark ? '0 0% 100%' : '0 0% 3.9%',
    '--secondary': hexToHSL(colors.secondary),
    '--secondary-foreground': isDark ? '0 0% 100%' : '0 0% 3.9%',
    '--accent': hexToHSL(colors.accent),
    '--accent-foreground': isDark ? '0 0% 100%' : '0 0% 3.9%',
    '--background': hexToHSL(colors.background),
    '--foreground': isDark ? '0 0% 98%' : '0 0% 3.9%',
    '--card': hexToHSL(colors.background),
    '--card-foreground': isDark ? '0 0% 98%' : '0 0% 3.9%',
    '--muted': isDark ? '240 3.7% 15.9%' : '240 4.8% 95.9%',
    '--muted-foreground': isDark ? '240 5% 64.9%' : '240 3.8% 46.1%',
    '--border': isDark ? '240 3.7% 15.9%' : '240 5.9% 90%',
    '--input': isDark ? '240 3.7% 15.9%' : '240 5.9% 90%',
    '--ring': hexToHSL(colors.primary),
    '--gradient-start': hexToHSL(colors.primary),
    '--gradient-mid': hexToHSL(colors.secondary),
    '--gradient-end': hexToHSL(colors.accent),
    '--glow-primary': hexToHSL(colors.primary),
    '--glow-secondary': hexToHSL(colors.secondary),
  };
}
