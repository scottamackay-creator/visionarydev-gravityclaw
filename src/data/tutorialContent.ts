export type TutorialType = 'portfolio' | 'blog' | 'saas';

export interface TutorialStep {
  id: number;
  title: string;
  description: string;
  avatarMessage: string;
  suggestedPrompts: string[];
  celebration?: string;
}

export interface TutorialTrack {
  id: TutorialType;
  name: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  icon: string;
  estimatedTime: string;
  steps: TutorialStep[];
  badge: string;
}

export const TUTORIAL_TRACKS: Record<TutorialType, TutorialTrack> = {
  portfolio: {
    id: 'portfolio',
    name: 'Personal Portfolio',
    description: 'Build a stunning personal portfolio to showcase your work',
    difficulty: 'Easy',
    icon: '👤',
    estimatedTime: '10-15 min',
    badge: 'Portfolio Pro',
    steps: [
      {
        id: 1,
        title: 'Create Hero Section',
        description: 'Start with a powerful first impression',
        avatarMessage: "Let's start with your hero section - this is the first thing people see! Tell Grok your name and what you do. 🚀",
        suggestedPrompts: [
          "Create a hero section with my name [Your Name] and tagline 'Creative Developer'",
          "Build a stunning hero with animated gradient background and my intro",
          "Design a full-screen hero section with a modern dark theme"
        ],
        celebration: "Amazing hero section! 🎉 Your portfolio is already looking professional!"
      },
      {
        id: 2,
        title: 'Add About Section',
        description: 'Tell your story',
        avatarMessage: "Now let's add an About section to tell visitors who you are! Share a bit about yourself. 💫",
        suggestedPrompts: [
          "Add an about section with my bio and a professional photo placeholder",
          "Create a two-column about section with skills on the side",
          "Build an about me section with glassmorphic card design"
        ],
        celebration: "Perfect! Your story is now part of your portfolio! ✨"
      },
      {
        id: 3,
        title: 'Create Skills Grid',
        description: 'Showcase your abilities',
        avatarMessage: "Time to show off your skills! Let's create a beautiful skills section with your expertise. 💪",
        suggestedPrompts: [
          "Add a skills section with icons for React, TypeScript, and Node.js",
          "Create a bento grid layout for my skills with progress bars",
          "Build a skills showcase with animated hover effects"
        ],
        celebration: "Your skills are looking impressive! 🔥"
      },
      {
        id: 4,
        title: 'Project Showcase',
        description: 'Display your best work',
        avatarMessage: "Now for the exciting part - let's showcase your projects! This is where you really shine. 🌟",
        suggestedPrompts: [
          "Create a projects section with 3 placeholder project cards",
          "Build a project grid with hover previews and tech stack tags",
          "Add a featured projects carousel with glassmorphic cards"
        ],
        celebration: "Your projects are displayed beautifully! 💎"
      },
      {
        id: 5,
        title: 'Contact Form & Footer',
        description: 'Let people reach you',
        avatarMessage: "Final step! Let's add a contact form so people can reach out, plus a polished footer. You're almost done! 🎯",
        suggestedPrompts: [
          "Add a contact section with a beautiful form and social links",
          "Create a contact form with animated input fields and a footer",
          "Build a full contact section with email form and social icons"
        ],
        celebration: "🎊 CONGRATULATIONS! You've built your complete portfolio! You're ready to show the world your work!"
      }
    ]
  },
  blog: {
    id: 'blog',
    name: 'Modern Blog',
    description: 'Create a content-focused blog with all the essentials',
    difficulty: 'Medium',
    icon: '📝',
    estimatedTime: '20-30 min',
    badge: 'Blog Builder',
    steps: [
      {
        id: 1,
        title: 'Blog Header & Navigation',
        description: 'Set up your blog structure',
        avatarMessage: "Let's create a sleek blog header with navigation! This sets the tone for your entire blog. 📰",
        suggestedPrompts: [
          "Create a blog header with logo, navigation menu, and search icon",
          "Build a sticky navbar with categories: Tech, Design, Life",
          "Design a modern blog header with dark theme and blur effect"
        ],
        celebration: "Great header! Your blog is taking shape! 🎉"
      },
      {
        id: 2,
        title: 'Featured Post Hero',
        description: 'Highlight your best content',
        avatarMessage: "Now let's create a featured post section to highlight your best article! ✨",
        suggestedPrompts: [
          "Add a featured post hero with large image and title overlay",
          "Create a hero section for the latest blog post with read time",
          "Build a full-width featured article with gradient overlay"
        ],
        celebration: "Your featured post looks amazing! 📖"
      },
      {
        id: 3,
        title: 'Blog Post Grid',
        description: 'Display your articles',
        avatarMessage: "Time to show your articles! Let's create a beautiful post grid. 📚",
        suggestedPrompts: [
          "Create a 3-column blog post grid with image cards",
          "Build a masonry-style post layout with categories and dates",
          "Add a blog post grid with hover effects and author info"
        ],
        celebration: "Your post grid looks professional! 🎨"
      },
      {
        id: 4,
        title: 'Sidebar with Categories',
        description: 'Help visitors navigate',
        avatarMessage: "Let's add a sidebar with categories, recent posts, and maybe a newsletter signup! 🔍",
        suggestedPrompts: [
          "Add a sidebar with categories, popular posts, and tags",
          "Create a sticky sidebar with search and category filters",
          "Build a sidebar with newsletter signup and social links"
        ],
        celebration: "Nice sidebar! Navigation is now easy! 👍"
      },
      {
        id: 5,
        title: 'Individual Post Template',
        description: 'Design the reading experience',
        avatarMessage: "Now let's design how a single blog post looks when someone reads it. 📄",
        suggestedPrompts: [
          "Create a single post template with large title and content area",
          "Design a blog post page with table of contents sidebar",
          "Build a post layout with author bio and related posts"
        ],
        celebration: "Beautiful reading experience! 📖✨"
      },
      {
        id: 6,
        title: 'Comments Section',
        description: 'Enable discussions',
        avatarMessage: "Let's add a comments section so readers can engage with your content! 💬",
        suggestedPrompts: [
          "Add a comments section with nested replies",
          "Create a modern comment thread with user avatars",
          "Build a discussion section with like buttons and timestamps"
        ],
        celebration: "Community engagement enabled! 🗣️"
      },
      {
        id: 7,
        title: 'Newsletter Signup',
        description: 'Build your audience',
        avatarMessage: "Time to grow your audience! Let's create an email signup section. 📧",
        suggestedPrompts: [
          "Add a newsletter signup section with email input",
          "Create a call-to-action for email subscribers with benefits",
          "Build a newsletter banner with gradient background"
        ],
        celebration: "Now you can build your audience! 📈"
      },
      {
        id: 8,
        title: 'Footer with Sitemap',
        description: 'Complete the blog',
        avatarMessage: "Final step! Let's add a professional footer to tie everything together. 🎯",
        suggestedPrompts: [
          "Create a footer with links, categories, and social icons",
          "Build a multi-column footer with sitemap and copyright",
          "Add a dark footer with newsletter form and navigation"
        ],
        celebration: "🎊 AMAZING! You've built a complete blog! You're ready to start publishing content!"
      }
    ]
  },
  saas: {
    id: 'saas',
    name: 'SaaS Landing Page',
    description: 'Build a professional product landing page that converts',
    difficulty: 'Hard',
    icon: '🚀',
    estimatedTime: '35-45 min',
    badge: 'SaaS Master',
    steps: [
      {
        id: 1,
        title: 'Sticky Navigation',
        description: 'Create a conversion-focused header',
        avatarMessage: "Let's start with a professional sticky navigation! Include your logo and a CTA button. 🎯",
        suggestedPrompts: [
          "Create a sticky nav with logo, menu links, and 'Get Started' CTA",
          "Build a transparent navbar that becomes solid on scroll",
          "Design a navigation bar with dropdown menus and sign in button"
        ],
        celebration: "Professional navigation complete! 🎉"
      },
      {
        id: 2,
        title: 'Hero with Animation',
        description: 'Make a powerful first impression',
        avatarMessage: "Now for the hero - this needs to instantly communicate value! Make it impressive. ✨",
        suggestedPrompts: [
          "Create a hero section with animated gradient and product mockup",
          "Build a hero with headline, subtext, two CTAs, and floating elements",
          "Design a full-screen hero with 3D-style product preview"
        ],
        celebration: "Wow! That hero is captivating! 🔥"
      },
      {
        id: 3,
        title: 'Social Proof',
        description: 'Build trust with logos',
        avatarMessage: "Let's add social proof! Logo clouds and trust signals convert visitors. 🏆",
        suggestedPrompts: [
          "Add a 'Trusted by' section with company logo placeholders",
          "Create a logo cloud with 'Used by 10,000+ teams' text",
          "Build a social proof bar with customer logos and stats"
        ],
        celebration: "Trust established! 💪"
      },
      {
        id: 4,
        title: 'Feature Grid',
        description: 'Showcase your product',
        avatarMessage: "Time to show what your product does! Let's create an impressive feature section. 💎",
        suggestedPrompts: [
          "Create a bento grid showcasing 6 key features with icons",
          "Build a feature section with alternating image/text layout",
          "Design a feature grid with glassmorphic cards and animations"
        ],
        celebration: "Features looking compelling! ⚡"
      },
      {
        id: 5,
        title: 'Pricing Table',
        description: 'Drive conversions',
        avatarMessage: "The pricing section is crucial! Let's make it clear and attractive. 💰",
        suggestedPrompts: [
          "Create a 3-tier pricing table with monthly/yearly toggle",
          "Build a pricing section with highlighted 'Popular' plan",
          "Design a pricing grid with feature comparison checkmarks"
        ],
        celebration: "Pricing looks professional! 💵"
      },
      {
        id: 6,
        title: 'Testimonials',
        description: 'Let customers speak',
        avatarMessage: "Nothing sells like happy customers! Let's add testimonials. 💬",
        suggestedPrompts: [
          "Add a testimonial carousel with customer photos and quotes",
          "Create a testimonial grid with company names and ratings",
          "Build a video testimonial section with play buttons"
        ],
        celebration: "Social proof amplified! 🌟"
      },
      {
        id: 7,
        title: 'FAQ Accordion',
        description: 'Answer common questions',
        avatarMessage: "Let's address common questions with an FAQ section. This reduces support load! ❓",
        suggestedPrompts: [
          "Create an FAQ accordion with 5-6 common questions",
          "Build an expandable FAQ section with smooth animations",
          "Design a two-column FAQ with categories"
        ],
        celebration: "Questions answered! 📋"
      },
      {
        id: 8,
        title: 'Integrations Showcase',
        description: 'Show compatibility',
        avatarMessage: "Show what your product works with! Integration sections boost confidence. 🔗",
        suggestedPrompts: [
          "Add an integrations section with tool logos",
          "Create a 'Works with' grid showing compatible apps",
          "Build an integrations showcase with category filters"
        ],
        celebration: "Integration ecosystem displayed! 🔌"
      },
      {
        id: 9,
        title: 'CTA & Demo Form',
        description: 'Capture leads',
        avatarMessage: "Time for a strong call-to-action section to capture those leads! 🎯",
        suggestedPrompts: [
          "Create a demo request form with name and email fields",
          "Build a CTA section with 'Start Free Trial' button",
          "Design a lead capture form with calendar booking option"
        ],
        celebration: "Lead capture ready! 📥"
      },
      {
        id: 10,
        title: 'Team Section',
        description: 'Add a human touch',
        avatarMessage: "People buy from people! Let's add a team section. 👥",
        suggestedPrompts: [
          "Add a team section with 4 member cards and roles",
          "Create a team grid with photos and social links",
          "Build a 'Meet the team' section with hover bios"
        ],
        celebration: "Human connection established! 🤝"
      },
      {
        id: 11,
        title: 'Trust & Security',
        description: 'Build confidence',
        avatarMessage: "Security badges and guarantees seal the deal! Let's add them. 🔒",
        suggestedPrompts: [
          "Add a security section with compliance badges and guarantees",
          "Create a trust badges row: SOC2, GDPR, SSL, etc.",
          "Build a security features section with encryption details"
        ],
        celebration: "Trust signals complete! 🛡️"
      },
      {
        id: 12,
        title: 'Footer & Sitemap',
        description: 'Finish strong',
        avatarMessage: "Final step! A professional footer to complete your landing page. You've done incredible work! 🏁",
        suggestedPrompts: [
          "Create a dark footer with sitemap, social links, and legal",
          "Build a comprehensive footer with newsletter and app store badges",
          "Design a footer with 4 columns and gradient border top"
        ],
        celebration: "🎊 INCREDIBLE! You've built a complete SaaS landing page! This is professional-grade work. You're officially a pro!"
      }
    ]
  }
};

export const SKILL_MODES = {
  tutorial: {
    id: 'tutorial' as const,
    name: 'Tutorial Mode',
    description: 'Learn step-by-step with guided tutorials',
    icon: 'GraduationCap',
    color: 'emerald',
    unlockRequirement: null,
    unlockLabel: 'Always available'
  },
  beginner: {
    id: 'beginner' as const,
    name: 'Beginner',
    description: 'Supportive explanations and gentle guidance',
    icon: 'Sprout',
    color: 'blue',
    unlockRequirement: { tutorialsCompleted: 1 },
    unlockLabel: 'Complete 1 tutorial'
  },
  pro: {
    id: 'pro' as const,
    name: 'Pro Mode',
    description: 'Concise, professional, cutting-edge techniques',
    icon: 'Zap',
    color: 'orange',
    unlockRequirement: { projectsCompleted: 3 },
    unlockLabel: 'Complete 3 projects'
  },
  mad: {
    id: 'mad' as const,
    name: 'Mad Scientist',
    description: 'Experimental, boundary-pushing, no limits',
    icon: 'Atom',
    color: 'purple',
    unlockRequirement: { projectsCompleted: 5 },
    unlockLabel: 'Complete 5 projects'
  }
} as const;

export type SkillMode = keyof typeof SKILL_MODES;

export const BADGES = {
  'first-steps': { name: 'First Steps', description: 'Complete your first tutorial', icon: '🎓' },
  'portfolio-pro': { name: 'Portfolio Pro', description: 'Complete the portfolio tutorial', icon: '👤' },
  'blog-builder': { name: 'Blog Builder', description: 'Complete the blog tutorial', icon: '📝' },
  'saas-master': { name: 'SaaS Master', description: 'Complete the SaaS tutorial', icon: '🚀' },
  'rising-star': { name: 'Rising Star', description: 'Complete 3 projects', icon: '⭐' },
  'power-user': { name: 'Power User', description: 'Complete 5 projects', icon: '💪' },
  'mad-genius': { name: 'Mad Genius', description: 'Unlock Mad Scientist mode', icon: '🧪' }
} as const;
