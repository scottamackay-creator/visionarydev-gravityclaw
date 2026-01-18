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
  // Cloud Services
  hostedSites: number;
  bandwidthGB: number;
  buildMinutes: number;
  edgeFunctionCalls: number;
  storageGB: number;
  customDomains: number;
  cdnType: 'standard' | 'priority' | 'dedicated';
  uptimeSLA: string;
  backupFrequency: 'none' | 'weekly' | 'daily' | 'hourly' | 'continuous';
  analyticsRetentionDays: number;
}

// New 2025 Market-Aligned Stripe Price IDs
const STRIPE_PRICES = {
  // Subscription Plans
  starter_monthly: "price_1SqouuF2ucekv9XJsgKRo72z",
  starter_annual: "price_1SqouwF2ucekv9XJFwuwRCcL",
  pro_monthly: "price_1SqouxF2ucekv9XJKx05PZBs",
  pro_annual: "price_1SqouzF2ucekv9XJnm98ilQz",
  business_monthly: "price_1SqouaF2ucekv9XJLRpqAte2",
  business_annual: "price_1SqoucF2ucekv9XJUb5DnPuN",
  enterprise_monthly: "price_1Sqov1F2ucekv9XJFkmwltpv",
  enterprise_annual: "price_1Sqov2F2ucekv9XJ0aZnPkYd",
  // Credit Packs
  boost_pack: "price_1SqounF2ucekv9XJpaOz6sfy",
  plus_pack: "price_1SqoupF2ucekv9XJs0mvElKT",
  power_pack: "price_1SqouqF2ucekv9XJ37sQ4SUl",
  unlimited_pack: "price_1SqousF2ucekv9XJq9OWPzv5",
};

export { STRIPE_PRICES };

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
    monthlyCredits: 75,
    dailyBonusCredits: 3,
    maxRollover: 0,
    monthlyPrice: 0,
    annualPrice: 0,
    stripePriceIdMonthly: "",
    stripePriceIdAnnual: "",
    // Cloud Services
    hostedSites: 1,
    bandwidthGB: 10,
    buildMinutes: 100,
    edgeFunctionCalls: 10000,
    storageGB: 1,
    customDomains: 0,
    cdnType: 'standard',
    uptimeSLA: '-',
    backupFrequency: 'none',
    analyticsRetentionDays: 7,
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
    monthlyCredits: 200,
    dailyBonusCredits: 4,
    maxRollover: 75,
    monthlyPrice: 19,
    annualPrice: 182,
    stripePriceIdMonthly: STRIPE_PRICES.starter_monthly,
    stripePriceIdAnnual: STRIPE_PRICES.starter_annual,
    // Cloud Services
    hostedSites: 5,
    bandwidthGB: 100,
    buildMinutes: 500,
    edgeFunctionCalls: 100000,
    storageGB: 5,
    customDomains: 3,
    cdnType: 'standard',
    uptimeSLA: '-',
    backupFrequency: 'weekly',
    analyticsRetentionDays: 30,
  },
  // Official Tester tier - Earned role for product testing (Pioneer)
  tester: {
    maxProjects: 15,
    maxStorage: 10,
    premiumTemplates: true,
    prioritySupport: true,
    customBranding: false,
    apiAccess: false,
    teamMembers: 2,
    allowedPersonas: ["safe", "friendly"],
    monthlyCredits: 300,
    dailyBonusCredits: 5,
    maxRollover: 100,
    monthlyPrice: 0,
    annualPrice: 0,
    stripePriceIdMonthly: "",
    stripePriceIdAnnual: "",
    // Cloud Services
    hostedSites: 10,
    bandwidthGB: 200,
    buildMinutes: 1000,
    edgeFunctionCalls: 200000,
    storageGB: 10,
    customDomains: 5,
    cdnType: 'standard',
    uptimeSLA: '-',
    backupFrequency: 'daily',
    analyticsRetentionDays: 60,
  },
  pro: {
    maxProjects: 50,
    maxStorage: 25,
    premiumTemplates: true,
    prioritySupport: true,
    customBranding: true,
    apiAccess: false,
    teamMembers: 3,
    allowedPersonas: ["safe", "friendly"],
    monthlyCredits: 400,
    dailyBonusCredits: 5,
    maxRollover: 150,
    monthlyPrice: 29,
    annualPrice: 278,
    stripePriceIdMonthly: STRIPE_PRICES.pro_monthly,
    stripePriceIdAnnual: STRIPE_PRICES.pro_annual,
    // Cloud Services
    hostedSites: 25,
    bandwidthGB: 500,
    buildMinutes: 2000,
    edgeFunctionCalls: 500000,
    storageGB: 25,
    customDomains: 10,
    cdnType: 'priority',
    uptimeSLA: '99.5%',
    backupFrequency: 'daily',
    analyticsRetentionDays: 90,
  },
  // NEW: Business tier - Scale your team
  business: {
    maxProjects: 100,
    maxStorage: 100,
    premiumTemplates: true,
    prioritySupport: true,
    customBranding: true,
    apiAccess: true,
    teamMembers: 10,
    allowedPersonas: ["safe", "friendly", "mad"],
    monthlyCredits: 1000,
    dailyBonusCredits: 8,
    maxRollover: 500,
    monthlyPrice: 59,
    annualPrice: 566,
    stripePriceIdMonthly: STRIPE_PRICES.business_monthly,
    stripePriceIdAnnual: STRIPE_PRICES.business_annual,
    // Cloud Services
    hostedSites: 50,
    bandwidthGB: 2000,
    buildMinutes: 5000,
    edgeFunctionCalls: 2000000,
    storageGB: 100,
    customDomains: 50,
    cdnType: 'priority',
    uptimeSLA: '99.9%',
    backupFrequency: 'hourly',
    analyticsRetentionDays: 365,
  },
  // Moderator tier - Earned role for community guardians (Guardian)
  moderator: {
    maxProjects: 50,
    maxStorage: 50,
    premiumTemplates: true,
    prioritySupport: true,
    customBranding: true,
    apiAccess: false,
    teamMembers: 5,
    allowedPersonas: ["safe", "friendly", "mad"],
    monthlyCredits: 750,
    dailyBonusCredits: 8,
    maxRollover: 300,
    monthlyPrice: 0,
    annualPrice: 0,
    stripePriceIdMonthly: "",
    stripePriceIdAnnual: "",
    // Cloud Services
    hostedSites: 25,
    bandwidthGB: 500,
    buildMinutes: 2000,
    edgeFunctionCalls: 500000,
    storageGB: 50,
    customDomains: 10,
    cdnType: 'priority',
    uptimeSLA: '99.5%',
    backupFrequency: 'daily',
    analyticsRetentionDays: 90,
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
    monthlyCredits: 2500,
    dailyBonusCredits: 15,
    maxRollover: Infinity,
    monthlyPrice: 99,
    annualPrice: 950,
    stripePriceIdMonthly: STRIPE_PRICES.enterprise_monthly,
    stripePriceIdAnnual: STRIPE_PRICES.enterprise_annual,
    // Cloud Services
    hostedSites: Infinity,
    bandwidthGB: Infinity,
    buildMinutes: Infinity,
    edgeFunctionCalls: Infinity,
    storageGB: Infinity,
    customDomains: Infinity,
    cdnType: 'dedicated',
    uptimeSLA: '99.99%',
    backupFrequency: 'continuous',
    analyticsRetentionDays: Infinity,
  },
};

// Export tier names for iteration
export const SUBSCRIPTION_TIERS = ["free", "starter", "tester", "pro", "business", "moderator", "enterprise"] as const;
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

// Credit Pack definitions for UI
export const CREDIT_PACKS = [
  { 
    name: "Boost Pack", 
    credits: 150, 
    price: 9, 
    priceId: STRIPE_PRICES.boost_pack,
    description: "Emergency top-up"
  },
  { 
    name: "Plus Pack", 
    credits: 400, 
    price: 19, 
    priceId: STRIPE_PRICES.plus_pack,
    description: "For light users"
  },
  { 
    name: "Power Pack", 
    credits: 1000, 
    price: 39, 
    priceId: STRIPE_PRICES.power_pack,
    description: "For regular builders",
    popular: true
  },
  { 
    name: "Unlimited Pack", 
    credits: 2500, 
    price: 79, 
    priceId: STRIPE_PRICES.unlimited_pack,
    description: "Best value for power users"
  },
] as const;
