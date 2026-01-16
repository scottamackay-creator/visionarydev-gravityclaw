// ============================================================================
// ETHICS MANIFEST - Single Source of Truth for All Ethical Claims
// ============================================================================
// This file defines the moral and legal boundaries of VisionaryDev.Pro.
// All public-facing claims MUST reference these constants.

export const ETHICS_MANIFEST = {
  // Clone/Design Inspiration Settings
  CLONE: {
    ORIGINALITY_THRESHOLD: 25, // Minimum % transformation for legal safety
    OWNED_SITES_FULL_FIDELITY: true, // Users can clone their own sites fully
    EXTERNAL_SITES_TRANSFORMED: true, // External sites always get transformed
    DISCLAIMER: "Your own sites: 100% fidelity. External sites: 25%+ transformation for legal compliance.",
    DISCLAIMER_SHORT: "Own sites: full clone. External: 25%+ original.",
    FEATURE_NAME: "Smart Design Inspiration", // Public-facing name
    FEATURE_DESCRIPTION: "Clone your own sites with 100% fidelity, or learn from any website with AI-powered 25%+ originality transformation.",
  },

  // AI Content Generation
  AI_CONTENT: {
    REQUIRES_REVIEW: true,
    DISCLAIMER: "AI-generated content should be reviewed before commercial use.",
    HALLUCINATION_WARNING: "AI may occasionally generate inaccurate information. Verify important details.",
  },

  // GODMODE Restrictions (even admins have some limits)
  GODMODE: {
    STILL_RESPECTS: [
      'audit_logging',
      'legal_compliance', 
      'user_safety',
      'clone_originality_for_external_sites',
      'no_malware_generation',
      'no_illegal_content',
    ],
    UNRESTRICTED: [
      'creative_freedom',
      'bold_design_choices',
      'experimental_features',
      'owned_site_full_clone',
      'advanced_personas',
    ],
    DISCLAIMER: "GODMODE enables powerful creation while maintaining core ethical and legal boundaries.",
  },

  // Self-Healing Platform
  SELF_HEALING: {
    TYPICAL_TIME: "within minutes", // Not "instantly" or "24/7 guaranteed"
    COVERAGE: "common issues", // Not "all issues"
    DISCLAIMER: "Our AI monitors and typically fixes common issues within minutes.",
  },

  // Performance Claims
  PERFORMANCE: {
    SITE_CREATION_TIME: "minutes", // Not "instantly"
    TYPICAL_FIRST_SITE: "10-15 minutes",
    DISCLAIMER: "Most users launch their first site within 10-15 minutes.",
  },

  // Competitive Claims
  COMPETITIVE: {
    ALLOW_UNVERIFIED_CLAIMS: false,
    LAST_VERIFIED_DATE: "2026-01-01",
    DISCLAIMER: "Pricing compared as of January 2026. Features and pricing subject to change.",
  },

  // User Responsibility
  USER_RESPONSIBILITY: {
    CONTENT: "You are responsible for content you publish.",
    LEGAL_REVIEW: "Consult legal counsel for commercial deployments.",
    COPYRIGHT: "Ensure you have rights to source materials when using design inspiration features.",
  },
} as const;

// Helper function to get clone disclaimer
export function getCloneDisclaimer(): string {
  return `Designs are automatically transformed ${ETHICS_MANIFEST.CLONE.ORIGINALITY_THRESHOLD}%+ to ensure originality.`;
}

// Helper function to check if claim is ethically safe
export function isClaimEthical(claim: string): boolean {
  const unsafePatterns = [
    /clone any (website|site) with (zero|no) restrictions/i,
    /100% fidelity/i,
    /ignore all.*limitations/i,
    /without content guidelines/i,
    /instantly/i, // Should be "quickly" or "in minutes"
    /guaranteed/i, // Should have caveats
  ];
  
  return !unsafePatterns.some(pattern => pattern.test(claim));
}

// Approved wording for features
export const APPROVED_FEATURE_WORDING = {
  clone: {
    title: "Smart Design Inspiration",
    description: "Clone your own sites with 100% fidelity, or learn from any website with AI-powered 25%+ originality transformation.",
    shortDesc: "Full clone for your sites, smart transformation for external",
  },
  selfHealing: {
    title: "Self-Healing Platform", 
    description: "Our AI monitors your site and typically fixes common issues within minutes, keeping your projects running smoothly.",
    shortDesc: "AI-powered issue detection and resolution",
  },
  aiPowered: {
    title: "AI-Powered Creation",
    description: "Describe what you want, and watch as AI helps build it in real-time with intelligent suggestions.",
    shortDesc: "Natural language to website creation",
  },
  speed: {
    title: "Lightning Fast",
    description: "From idea to deployed site in minutes. No coding required, no complex setups.",
    shortDesc: "Quick creation without technical barriers",
  },
} as const;
