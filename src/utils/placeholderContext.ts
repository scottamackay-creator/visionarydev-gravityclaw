import { PlaceholderContext } from "@/components/editor/SmartPlaceholder";

// Map of section types to suggested prompts
const sectionPromptMap: Record<string, string[]> = {
  hero: [
    "Professional business team celebrating success in modern office",
    "Abstract geometric shapes with gradient colors for hero background",
    "Dynamic startup team brainstorming in creative workspace",
    "Inspirational landscape at golden hour",
  ],
  feature: [
    "Clean minimalist icon representing innovation",
    "Abstract 3D shape symbolizing technology",
    "Simple geometric illustration for feature highlight",
  ],
  testimonial: [
    "Professional headshot with friendly expression and neutral background",
    "Business professional portrait, warm lighting, confident smile",
  ],
  product: [
    "Product photography with clean white background and studio lighting",
    "Premium product showcase with soft shadows and elegant presentation",
  ],
  team: [
    "Professional team member headshot, friendly expression, office background",
    "Business portrait with natural lighting and welcoming smile",
  ],
  cta: [
    "Abstract gradient background with subtle motion blur",
    "Dynamic abstract shapes suggesting forward movement",
  ],
  gallery: [
    "High-quality lifestyle photography",
    "Professional product or portfolio image",
  ],
  background: [
    "Seamless abstract pattern with subtle gradients",
    "Minimalist geometric background design",
  ],
};

// Video-specific prompt suggestions
const videoPromptMap: Record<string, string[]> = {
  hero: [
    "Cinematic slow-motion footage of modern cityscape at sunset",
    "Abstract flowing particles with smooth camera movement",
    "Time-lapse of clouds moving over mountains",
  ],
  product: [
    "360-degree product showcase with smooth rotation",
    "Product reveal with elegant lighting animation",
  ],
  background: [
    "Smooth abstract gradient animation loop",
    "Subtle particle effects with gentle movement",
  ],
  testimonial: [
    "Professional talking head video background with bokeh",
  ],
};

export function extractContext(element: {
  id: string;
  type: string;
  content: string;
  styles?: Record<string, string>;
  position?: { x: number; y: number };
}, nearbyElements?: Array<{ type: string; content: string }>): PlaceholderContext {
  // Try to detect section type from element or nearby content
  let sectionType = detectSectionType(element, nearbyElements);
  
  // Extract any nearby text for context
  const nearbyText = extractNearbyText(nearbyElements);
  
  // Determine aspect ratio from styles if available
  const aspectRatio = element.styles?.aspectRatio || 
    detectAspectRatio(element.styles?.width, element.styles?.height) || 
    "16:9";
  
  // Generate suggested prompt based on context
  const suggestedPrompt = generateSuggestedPrompt(sectionType, nearbyText, element.type === "video");
  
  return {
    sectionType,
    nearbyText,
    suggestedPrompt,
    aspectRatio,
  };
}

function detectSectionType(
  element: { type: string; content: string; styles?: Record<string, string> },
  nearbyElements?: Array<{ type: string; content: string }>
): string {
  // Check element type first
  if (element.type === "hero" || element.type === "cta") {
    return element.type;
  }
  
  // Look at nearby elements for clues
  if (nearbyElements) {
    const contentLower = nearbyElements
      .map(e => e.content.toLowerCase())
      .join(" ");
    
    if (contentLower.includes("testimonial") || contentLower.includes("review") || contentLower.includes("said")) {
      return "testimonial";
    }
    if (contentLower.includes("team") || contentLower.includes("about us") || contentLower.includes("our people")) {
      return "team";
    }
    if (contentLower.includes("feature") || contentLower.includes("benefit")) {
      return "feature";
    }
    if (contentLower.includes("product") || contentLower.includes("buy") || contentLower.includes("shop")) {
      return "product";
    }
    if (contentLower.includes("get started") || contentLower.includes("sign up") || contentLower.includes("try")) {
      return "cta";
    }
  }
  
  // Default based on position or size hints
  return "general";
}

function extractNearbyText(nearbyElements?: Array<{ type: string; content: string }>): string {
  if (!nearbyElements) return "";
  
  return nearbyElements
    .filter(e => e.type === "heading" || e.type === "paragraph" || e.type === "text")
    .map(e => e.content)
    .slice(0, 3)
    .join(" ")
    .substring(0, 200);
}

function detectAspectRatio(width?: string, height?: string): string | null {
  if (!width || !height) return null;
  
  const w = parseFloat(width);
  const h = parseFloat(height);
  
  if (isNaN(w) || isNaN(h)) return null;
  
  const ratio = w / h;
  
  if (ratio > 1.7) return "16:9";
  if (ratio > 1.2) return "4:3";
  if (ratio > 0.9) return "1:1";
  if (ratio > 0.6) return "3:4";
  return "9:16";
}

function generateSuggestedPrompt(
  sectionType: string,
  nearbyText: string,
  isVideo: boolean
): string {
  const promptMap = isVideo ? videoPromptMap : sectionPromptMap;
  const prompts = promptMap[sectionType] || promptMap.background || [];
  
  // Pick a random prompt from the suggestions
  const basePrompt = prompts[Math.floor(Math.random() * prompts.length)] || 
    (isVideo 
      ? "Smooth abstract animation with elegant movement"
      : "Professional high-quality image with modern aesthetic");
  
  // If we have nearby text, try to incorporate context
  if (nearbyText && nearbyText.length > 10) {
    // Extract keywords from nearby text
    const keywords = nearbyText
      .split(/\s+/)
      .filter(word => word.length > 4)
      .slice(0, 3)
      .join(", ");
    
    if (keywords) {
      return `${basePrompt}, related to: ${keywords}`;
    }
  }
  
  return basePrompt;
}

export function getStylePrompt(style: string): string {
  const stylePrompts: Record<string, string> = {
    photo: "Professional photography, high resolution, sharp focus, natural lighting",
    illustration: "Modern digital illustration, vibrant colors, clean lines, professional artwork",
    icon: "Clean minimal icon design, flat design, vector style, simple geometric shapes",
    hero: "Ultra high quality hero image, cinematic lighting, professional photography",
    background: "Seamless pattern, abstract background, subtle gradient, minimalist design",
    abstract: "Abstract art, geometric shapes, bold colors, modern design",
    "3d": "3D rendered image, realistic materials, professional lighting, high detail",
    minimal: "Minimalist design, lots of white space, simple and elegant",
  };
  
  return stylePrompts[style] || stylePrompts.illustration;
}

export function getCreditCost(mediaType: "image" | "video", options?: {
  variations?: number;
  duration?: number;
}): number {
  if (mediaType === "image") {
    return options?.variations === 4 ? 5 : 2;
  }
  
  // Video costs based on duration
  const duration = options?.duration || 5;
  if (duration <= 15) return 10;
  if (duration <= 30) return 15;
  return 20;
}
