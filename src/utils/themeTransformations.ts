import { ThemeColors } from "@/data/themes";

export interface ThemeTransformation {
  id: string;
  name: string;
  icon: string;
  description: string;
  transform: (colors: ThemeColors) => ThemeColors;
}

// Utility functions for color manipulation
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 0, g: 0, b: 0 };
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(x => {
    const hex = Math.round(Math.max(0, Math.min(255, x))).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  h /= 360; s /= 100; l /= 100;
  let r, g, b;

  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

export function lightenColor(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  hsl.l = Math.min(100, hsl.l + amount);
  const newRgb = hslToRgb(hsl.h, hsl.s, hsl.l);
  return rgbToHex(newRgb.r, newRgb.g, newRgb.b);
}

export function darkenColor(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  hsl.l = Math.max(0, hsl.l - amount);
  const newRgb = hslToRgb(hsl.h, hsl.s, hsl.l);
  return rgbToHex(newRgb.r, newRgb.g, newRgb.b);
}

export function saturateColor(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  hsl.s = Math.min(100, hsl.s + amount);
  const newRgb = hslToRgb(hsl.h, hsl.s, hsl.l);
  return rgbToHex(newRgb.r, newRgb.g, newRgb.b);
}

export function desaturateColor(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  hsl.s = Math.max(0, hsl.s - amount);
  const newRgb = hslToRgb(hsl.h, hsl.s, hsl.l);
  return rgbToHex(newRgb.r, newRgb.g, newRgb.b);
}

export function shiftHue(hex: string, degrees: number): string {
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  hsl.h = (hsl.h + degrees + 360) % 360;
  const newRgb = hslToRgb(hsl.h, hsl.s, hsl.l);
  return rgbToHex(newRgb.r, newRgb.g, newRgb.b);
}

export function warmColor(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  return rgbToHex(
    Math.min(255, rgb.r + amount * 2),
    rgb.g,
    Math.max(0, rgb.b - amount)
  );
}

export function coolColor(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  return rgbToHex(
    Math.max(0, rgb.r - amount),
    rgb.g,
    Math.min(255, rgb.b + amount * 2)
  );
}

// Pre-defined theme transformations
export const themeTransformations: ThemeTransformation[] = [
  {
    id: "softer",
    name: "More Soft",
    icon: "☁️",
    description: "Gentle, easy on the eyes",
    transform: (colors) => ({
      primary: desaturateColor(lightenColor(colors.primary, 10), 15),
      secondary: desaturateColor(lightenColor(colors.secondary, 10), 15),
      accent: desaturateColor(lightenColor(colors.accent, 8), 10),
      background: lightenColor(colors.background, 5)
    })
  },
  {
    id: "lighter",
    name: "Lighter",
    icon: "☀️",
    description: "Brighter, more airy",
    transform: (colors) => ({
      primary: lightenColor(colors.primary, 15),
      secondary: lightenColor(colors.secondary, 15),
      accent: lightenColor(colors.accent, 15),
      background: lightenColor(colors.background, 20)
    })
  },
  {
    id: "darker",
    name: "Darker",
    icon: "🌙",
    description: "Deep, rich tones",
    transform: (colors) => ({
      primary: darkenColor(colors.primary, 10),
      secondary: darkenColor(colors.secondary, 10),
      accent: darkenColor(colors.accent, 10),
      background: darkenColor(colors.background, 20)
    })
  },
  {
    id: "rock-and-roll",
    name: "Rock and Roll",
    icon: "🎸",
    description: "Bold reds, blacks, edgy",
    transform: (colors) => ({
      primary: shiftHue(saturateColor(colors.primary, 20), -30),
      secondary: "#DC2626",
      accent: "#FACC15",
      background: darkenColor(colors.background, 30)
    })
  },
  {
    id: "more-color",
    name: "More Color",
    icon: "🎨",
    description: "Vibrant and saturated",
    transform: (colors) => ({
      primary: saturateColor(colors.primary, 25),
      secondary: saturateColor(colors.secondary, 25),
      accent: saturateColor(colors.accent, 30),
      background: colors.background
    })
  },
  {
    id: "more-soul",
    name: "More Soul",
    icon: "💜",
    description: "Warm earth tones, organic",
    transform: (colors) => ({
      primary: warmColor(desaturateColor(colors.primary, 10), 15),
      secondary: warmColor(colors.secondary, 20),
      accent: warmColor(saturateColor(colors.accent, 5), 10),
      background: warmColor(colors.background, 5)
    })
  },
  {
    id: "pastel-me",
    name: "Pastel Me",
    icon: "🌸",
    description: "Soft pastel colors",
    transform: (colors) => ({
      primary: desaturateColor(lightenColor(colors.primary, 25), 30),
      secondary: desaturateColor(lightenColor(colors.secondary, 25), 30),
      accent: desaturateColor(lightenColor(colors.accent, 25), 30),
      background: lightenColor(colors.background, 15)
    })
  },
  {
    id: "neon-vibes",
    name: "Neon Vibes",
    icon: "💫",
    description: "High saturation, glowing",
    transform: (colors) => ({
      primary: saturateColor(lightenColor(colors.primary, 10), 40),
      secondary: saturateColor(colors.secondary, 50),
      accent: saturateColor(lightenColor(colors.accent, 5), 45),
      background: darkenColor(colors.background, 25)
    })
  },
  {
    id: "minimalist",
    name: "Minimalist",
    icon: "◽",
    description: "Clean, reduced palette",
    transform: (colors) => ({
      primary: desaturateColor(colors.primary, 40),
      secondary: desaturateColor(colors.secondary, 50),
      accent: desaturateColor(colors.accent, 35),
      background: colors.background
    })
  },
  {
    id: "vintage",
    name: "Vintage",
    icon: "📺",
    description: "Sepia-toned, retro",
    transform: (colors) => ({
      primary: warmColor(desaturateColor(colors.primary, 25), 20),
      secondary: warmColor(desaturateColor(colors.secondary, 30), 25),
      accent: warmColor(desaturateColor(colors.accent, 20), 15),
      background: warmColor(desaturateColor(colors.background, 10), 10)
    })
  },
  {
    id: "futuristic",
    name: "Futuristic",
    icon: "🚀",
    description: "Cyan, purple, tech",
    transform: (colors) => ({
      primary: shiftHue(saturateColor(colors.primary, 15), 180),
      secondary: "#8B5CF6",
      accent: "#22D3EE",
      background: darkenColor(colors.background, 25)
    })
  },
  {
    id: "cozy",
    name: "Cozy",
    icon: "🛋️",
    description: "Warm browns, creams",
    transform: (colors) => ({
      primary: warmColor(desaturateColor(colors.primary, 15), 25),
      secondary: "#D97706",
      accent: "#FBBF24",
      background: warmColor(lightenColor(colors.background, 10), 15)
    })
  },
  {
    id: "ocean",
    name: "Ocean",
    icon: "🌊",
    description: "Blues, teals, aqua",
    transform: (colors) => ({
      primary: coolColor(saturateColor(colors.primary, 10), 15),
      secondary: "#0EA5E9",
      accent: "#14B8A6",
      background: coolColor(colors.background, 10)
    })
  },
  {
    id: "forest",
    name: "Forest",
    icon: "🌲",
    description: "Greens, earthy tones",
    transform: (colors) => ({
      primary: "#22C55E",
      secondary: "#84CC16",
      accent: "#10B981",
      background: warmColor(darkenColor(colors.background, 5), 5)
    })
  },
  {
    id: "sunset",
    name: "Sunset",
    icon: "🌅",
    description: "Oranges, pinks, warm",
    transform: (colors) => ({
      primary: "#F97316",
      secondary: "#EC4899",
      accent: "#FACC15",
      background: warmColor(colors.background, 10)
    })
  },
  {
    id: "midnight",
    name: "Midnight",
    icon: "🌌",
    description: "Deep blues, stars",
    transform: (colors) => ({
      primary: "#6366F1",
      secondary: "#8B5CF6",
      accent: "#C084FC",
      background: "#0A0A1A"
    })
  }
];

export function applyTransformation(colors: ThemeColors, transformId: string): ThemeColors {
  const transformation = themeTransformations.find(t => t.id === transformId);
  if (!transformation) return colors;
  return transformation.transform(colors);
}

export function stackTransformations(colors: ThemeColors, transformIds: string[]): ThemeColors {
  return transformIds.reduce((currentColors, transformId) => {
    return applyTransformation(currentColors, transformId);
  }, colors);
}
