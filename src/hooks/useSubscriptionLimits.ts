import { useAuth } from "@/contexts/AuthContext";

interface SubscriptionLimits {
  maxProjects: number;
  maxStorage: number; // in GB
  premiumTemplates: boolean;
  prioritySupport: boolean;
  customBranding: boolean;
  apiAccess: boolean;
  teamMembers: number;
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
  },
  pro: {
    maxProjects: 25,
    maxStorage: 50,
    premiumTemplates: true,
    prioritySupport: true,
    customBranding: true,
    apiAccess: false,
    teamMembers: 5,
  },
  enterprise: {
    maxProjects: Infinity,
    maxStorage: Infinity,
    premiumTemplates: true,
    prioritySupport: true,
    customBranding: true,
    apiAccess: true,
    teamMembers: Infinity,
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
