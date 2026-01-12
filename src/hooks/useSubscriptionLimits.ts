import { useAuth } from "@/contexts/AuthContext";
import type { Persona } from "@/components/chat/PersonaSelector";

interface SubscriptionLimits {
  maxProjects: number;
  maxStorage: number; // in GB
  premiumTemplates: boolean;
  prioritySupport: boolean;
  customBranding: boolean;
  apiAccess: boolean;
  teamMembers: number;
  allowedPersonas: Persona[];
  // Credit system
  monthlyCredits: number;
  dailyBonusCredits: number;
  maxRollover: number;
  // Pricing
  monthlyPrice: number;
  annualPrice: number;
  stripePriceIdMonthly: string;
  stripePriceIdAnnual: string;
}

const SUBSCRIPTION_LIMITS: Record<string, SubscriptionLimits> = {
  free: {
    maxProjects: 3,
    maxStorage: 1,
    premiumTemplates: false,
    prioritySupport: false,
    customBranding: false,
    apiAccess: false,
    teamMembers: 1,
    allowedPersonas: ["safe"],
    // Credits
    monthlyCredits: 50,
    dailyBonusCredits: 2,
    maxRollover: 0,
    // Pricing (no change for free)
    monthlyPrice: 0,
    annualPrice: 0,
    stripePriceIdMonthly: "",
    stripePriceIdAnnual: "",
  },
  starter: {
    maxProjects: 10,
    maxStorage: 5,
    premiumTemplates: false,
    prioritySupport: false,
    customBranding: false,
    apiAccess: false,
    teamMembers: 1,
    allowedPersonas: ["safe", "friendly"],
    // Credits
    monthlyCredits: 150,
    dailyBonusCredits: 3,
    maxRollover: 50,
    // Pricing - $13/mo or $132/year (+10%)
    monthlyPrice: 13,
    annualPrice: 132,
    stripePriceIdMonthly: "price_1SoYc7F2ucekv9XJEA623cHN",
    stripePriceIdAnnual: "price_1SoYc9F2ucekv9XJVgDjL85y",
  },
  pro: {
    maxProjects: 50,
    maxStorage: 50,
    premiumTemplates: true,
    prioritySupport: true,
    customBranding: true,
    apiAccess: false,
    teamMembers: 5,
    allowedPersonas: ["safe", "friendly"],
    // Credits
    monthlyCredits: 500,
    dailyBonusCredits: 5,
    maxRollover: 200,
    // Pricing - $26/mo or $250/year (+10%)
    monthlyPrice: 26,
    annualPrice: 250,
    stripePriceIdMonthly: "price_1SoYcBF2ucekv9XJjGI5PfK2",
    stripePriceIdAnnual: "price_1SoYcCF2ucekv9XJQI13HKHB",
  },
  enterprise: {
    maxProjects: Infinity,
    maxStorage: Infinity,
    premiumTemplates: true,
    prioritySupport: true,
    customBranding: true,
    apiAccess: true,
    teamMembers: Infinity,
    allowedPersonas: ["safe", "friendly", "mad"],
    // Credits
    monthlyCredits: 2000,
    dailyBonusCredits: 10,
    maxRollover: Infinity,
    // Pricing - $98/mo or $937/year (+10%)
    monthlyPrice: 98,
    annualPrice: 937,
    stripePriceIdMonthly: "price_1SoYcEF2ucekv9XJ8MO600Of",
    stripePriceIdAnnual: "price_1SoYcGF2ucekv9XJYD0fV8PV",
  },
};

// Export tier names for iteration
export const SUBSCRIPTION_TIERS = ["free", "starter", "pro", "enterprise"] as const;
export type SubscriptionTier = typeof SUBSCRIPTION_TIERS[number];

export function useSubscriptionLimits(): SubscriptionLimits {
  const { subscriptionTier } = useAuth();
  return SUBSCRIPTION_LIMITS[subscriptionTier] || SUBSCRIPTION_LIMITS.free;
}

export function getSubscriptionLimits(tier: string): SubscriptionLimits {
  return SUBSCRIPTION_LIMITS[tier] || SUBSCRIPTION_LIMITS.free;
}

export function useCanCreateProject(currentProjectCount: number): boolean {
  const limits = useSubscriptionLimits();
  return currentProjectCount < limits.maxProjects;
}

export function useCanAccessPersona(persona: Persona): boolean {
  const limits = useSubscriptionLimits();
  return limits.allowedPersonas.includes(persona);
}

// Credit consumption costs
export const CREDIT_COSTS = {
  AI_CHAT_SIMPLE: 1,
  AI_CHAT_COMPLEX: 3,
  AI_IMAGE_GENERATION: 2,
  SEO_ANALYSIS: 1,
  WEBSITE_CLONE: 5,
  TEMPLATE_APPLY: 0,
  PUBLISH: 0,
} as const;
