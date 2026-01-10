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
  },
  pro: {
    maxProjects: 25,
    maxStorage: 50,
    premiumTemplates: true,
    prioritySupport: true,
    customBranding: true,
    apiAccess: false,
    teamMembers: 5,
    allowedPersonas: ["safe", "friendly"],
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
  },
};

export function useSubscriptionLimits(): SubscriptionLimits {
  const { subscriptionTier } = useAuth();
  return SUBSCRIPTION_LIMITS[subscriptionTier] || SUBSCRIPTION_LIMITS.free;
}

export function useCanCreateProject(currentProjectCount: number): boolean {
  const limits = useSubscriptionLimits();
  return currentProjectCount < limits.maxProjects;
}

export function useCanAccessPersona(persona: Persona): boolean {
  const limits = useSubscriptionLimits();
  return limits.allowedPersonas.includes(persona);
}
