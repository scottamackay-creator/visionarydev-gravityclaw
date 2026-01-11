export interface CategoryTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  keywords: string[];
  defaultSections: string[];
  suggestedColors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
  };
  designStyle: string;
  referencesSites: string[];
}

export const CATEGORY_TEMPLATES: CategoryTemplate[] = [
  {
    id: "saas-dashboard",
    name: "SaaS Dashboard",
    category: "saas",
    description: "Modern SaaS product with dashboard, analytics, and team features",
    keywords: ["saas", "dashboard", "analytics", "platform", "tool", "software", "subscription", "app"],
    defaultSections: ["hero", "features-bento", "pricing", "testimonials", "cta", "footer"],
    suggestedColors: {
      primary: "#667eea",
      secondary: "#764ba2",
      accent: "#f093fb",
      background: "#0a0a0a",
    },
    designStyle: "Dark mode with glassmorphism, gradient accents, and subtle animations",
    referencesSites: ["linear.app", "vercel.com", "raycast.com", "supabase.com"],
  },
  {
    id: "ecommerce-store",
    name: "E-Commerce Store",
    category: "ecommerce",
    description: "Beautiful online store with product showcase and checkout",
    keywords: ["shop", "store", "ecommerce", "sell", "products", "marketplace", "cart", "buy"],
    defaultSections: ["hero-product", "featured-products", "categories", "testimonials", "newsletter", "footer"],
    suggestedColors: {
      primary: "#10b981",
      secondary: "#06b6d4",
      accent: "#f59e0b",
      background: "#fafafa",
    },
    designStyle: "Clean, minimal with bold product imagery and smooth interactions",
    referencesSites: ["apple.com/store", "glossier.com", "allbirds.com", "warbyparker.com"],
  },
  {
    id: "portfolio-creative",
    name: "Creative Portfolio",
    category: "portfolio",
    description: "Stunning personal portfolio for designers, developers, and creatives",
    keywords: ["portfolio", "personal", "resume", "cv", "showcase", "freelance", "designer", "developer", "creative"],
    defaultSections: ["hero-intro", "work-grid", "about", "skills", "contact", "footer"],
    suggestedColors: {
      primary: "#3b82f6",
      secondary: "#8b5cf6",
      accent: "#ec4899",
      background: "#0f0f0f",
    },
    designStyle: "Bold typography, unique layouts, stunning visual effects",
    referencesSites: ["stripe.com", "framer.com", "awwwards.com winners"],
  },
  {
    id: "social-community",
    name: "Social Community",
    category: "social",
    description: "Social platform for communities, creators, or teams",
    keywords: ["social", "community", "chat", "messaging", "network", "forum", "connect", "share", "group"],
    defaultSections: ["hero-community", "features", "how-it-works", "testimonials", "cta", "footer"],
    suggestedColors: {
      primary: "#7c3aed",
      secondary: "#ec4899",
      accent: "#f97316",
      background: "#0a0a0a",
    },
    designStyle: "Vibrant, energetic with playful animations and social proof",
    referencesSites: ["discord.com", "slack.com", "figma.com/community"],
  },
  {
    id: "fitness-health",
    name: "Fitness & Health",
    category: "fitness",
    description: "Fitness app, gym, or health & wellness platform",
    keywords: ["fitness", "workout", "gym", "exercise", "health", "training", "wellness", "yoga", "nutrition", "sport"],
    defaultSections: ["hero-action", "features", "plans", "trainers", "testimonials", "app-download", "footer"],
    suggestedColors: {
      primary: "#10b981",
      secondary: "#14b8a6",
      accent: "#f97316",
      background: "#0a0a0a",
    },
    designStyle: "High-energy, bold imagery, motivational tone with smooth animations",
    referencesSites: ["peloton.com", "strava.com", "nike.com/training", "headspace.com"],
  },
  {
    id: "education-learning",
    name: "Education & Learning",
    category: "education",
    description: "Online courses, tutorials, or educational platform",
    keywords: ["education", "learning", "course", "tutorial", "school", "teach", "training", "lesson", "academy"],
    defaultSections: ["hero-learning", "courses", "instructors", "testimonials", "pricing", "faq", "footer"],
    suggestedColors: {
      primary: "#6366f1",
      secondary: "#8b5cf6",
      accent: "#06b6d4",
      background: "#fafafa",
    },
    designStyle: "Clean, approachable, trustworthy with progress indicators",
    referencesSites: ["masterclass.com", "coursera.org", "skillshare.com", "brilliant.org"],
  },
  {
    id: "finance-fintech",
    name: "Finance & Fintech",
    category: "finance",
    description: "Banking, investment, or financial technology platform",
    keywords: ["finance", "fintech", "banking", "money", "investment", "trading", "crypto", "payment", "wallet"],
    defaultSections: ["hero-secure", "features", "security", "pricing", "testimonials", "trust", "footer"],
    suggestedColors: {
      primary: "#0ea5e9",
      secondary: "#6366f1",
      accent: "#10b981",
      background: "#0f172a",
    },
    designStyle: "Professional, trustworthy, dark with subtle gradients and security emphasis",
    referencesSites: ["stripe.com", "mercury.com", "brex.com", "robinhood.com"],
  },
  {
    id: "travel-booking",
    name: "Travel & Booking",
    category: "travel",
    description: "Travel, hotel booking, or vacation planning platform",
    keywords: ["travel", "booking", "hotel", "flight", "vacation", "trip", "tourism", "destination", "holiday"],
    defaultSections: ["hero-destination", "search", "destinations", "experiences", "reviews", "newsletter", "footer"],
    suggestedColors: {
      primary: "#0891b2",
      secondary: "#059669",
      accent: "#f59e0b",
      background: "#fafafa",
    },
    designStyle: "Aspirational, image-heavy, immersive with smooth search UX",
    referencesSites: ["airbnb.com", "booking.com", "kayak.com", "tripadvisor.com"],
  },
  {
    id: "food-restaurant",
    name: "Food & Restaurant",
    category: "food",
    description: "Restaurant, food delivery, or recipe platform",
    keywords: ["food", "restaurant", "recipe", "cooking", "delivery", "menu", "cafe", "dining", "order"],
    defaultSections: ["hero-menu", "menu", "about", "gallery", "reviews", "reservation", "footer"],
    suggestedColors: {
      primary: "#dc2626",
      secondary: "#ea580c",
      accent: "#16a34a",
      background: "#fafaf9",
    },
    designStyle: "Warm, appetizing, strong imagery with smooth ordering flow",
    referencesSites: ["doordash.com", "sweetgreen.com", "chipotle.com", "reservation platforms"],
  },
  {
    id: "media-streaming",
    name: "Media & Streaming",
    category: "media",
    description: "Video streaming, music, or podcast platform",
    keywords: ["media", "streaming", "video", "music", "podcast", "entertainment", "content", "show", "movie"],
    defaultSections: ["hero-featured", "content-grid", "categories", "pricing", "devices", "footer"],
    suggestedColors: {
      primary: "#7c3aed",
      secondary: "#db2777",
      accent: "#f59e0b",
      background: "#0a0a0a",
    },
    designStyle: "Immersive dark theme, large media thumbnails, Netflix-style UI",
    referencesSites: ["netflix.com", "spotify.com", "twitch.tv", "youtube.com"],
  },
  {
    id: "productivity-tools",
    name: "Productivity Tools",
    category: "productivity",
    description: "Task management, notes, or organization tools",
    keywords: ["productivity", "todo", "task", "calendar", "notes", "organizer", "planning", "time", "project"],
    defaultSections: ["hero-demo", "features", "integrations", "testimonials", "pricing", "cta", "footer"],
    suggestedColors: {
      primary: "#8b5cf6",
      secondary: "#6366f1",
      accent: "#ec4899",
      background: "#0a0a0a",
    },
    designStyle: "Clean, focused, minimal distractions with smooth animations",
    referencesSites: ["notion.so", "linear.app", "todoist.com", "cron.com"],
  },
  {
    id: "healthcare-medical",
    name: "Healthcare & Medical",
    category: "healthcare",
    description: "Healthcare, telehealth, or medical services platform",
    keywords: ["healthcare", "medical", "doctor", "patient", "clinic", "appointment", "telehealth", "hospital", "health"],
    defaultSections: ["hero-care", "services", "doctors", "booking", "testimonials", "trust", "footer"],
    suggestedColors: {
      primary: "#0891b2",
      secondary: "#0d9488",
      accent: "#10b981",
      background: "#f0fdfa",
    },
    designStyle: "Calming, professional, accessible with clear CTAs and trust signals",
    referencesSites: ["one.medical", "zocdoc.com", "teladoc.com", "hims.com"],
  },
];

export function detectBestTemplate(projectIdea: string): CategoryTemplate {
  const lowerIdea = projectIdea.toLowerCase();
  
  // Score each template based on keyword matches
  let bestMatch: CategoryTemplate = CATEGORY_TEMPLATES[0];
  let bestScore = 0;
  
  for (const template of CATEGORY_TEMPLATES) {
    let score = 0;
    for (const keyword of template.keywords) {
      if (lowerIdea.includes(keyword)) {
        score += keyword.length; // Longer keyword matches score higher
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = template;
    }
  }
  
  return bestMatch;
}

export function getTemplateById(id: string): CategoryTemplate | undefined {
  return CATEGORY_TEMPLATES.find(t => t.id === id);
}

export function getTemplatesByCategory(category: string): CategoryTemplate[] {
  return CATEGORY_TEMPLATES.filter(t => t.category === category);
}
