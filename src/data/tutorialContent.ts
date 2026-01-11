// Skill Modes - 3 levels of Grok mentorship
export const SKILL_MODES = {
  beginner: {
    id: 'beginner' as const,
    name: 'Beginner',
    description: 'Supportive explanations and gentle guidance',
    icon: 'Sprout',
    color: 'blue',
  },
  pro: {
    id: 'pro' as const,
    name: 'Pro Mode',
    description: 'Concise, professional, cutting-edge techniques',
    icon: 'Zap',
    color: 'orange',
  },
  mad: {
    id: 'mad' as const,
    name: 'Mad Scientist',
    description: 'Experimental, boundary-pushing, no limits',
    icon: 'Atom',
    color: 'purple',
  }
} as const;

export type SkillMode = keyof typeof SKILL_MODES;

// Achievement badges
export const BADGES = {
  'rising-star': { name: 'Rising Star', description: 'Complete 3 projects', icon: '⭐' },
  'power-user': { name: 'Power User', description: 'Complete 5 projects', icon: '💪' },
  'mad-genius': { name: 'Mad Genius', description: 'Unlock Mad Scientist mode', icon: '🧪' }
} as const;
