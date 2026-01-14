import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

type RelationshipStage = 'new_friend' | 'getting_to_know' | 'trusted_partner' | 'best_friend';
type GreetingStyle = 'casual' | 'professional' | 'playful' | 'warm';
type EmojiLevel = 'none' | 'minimal' | 'moderate' | 'expressive';

interface GrokPersonalityState {
  relationshipStage: RelationshipStage;
  nickname?: string;
  greetingStyle: GreetingStyle;
  emojiLevel: EmojiLevel;
  likesPraise: boolean;
  favoriteCelebration: string;
  totalInteractions: number;
  totalProjectsTogether: number;
  firstMetAt?: string;
  lastFrustrationDetectedAt?: string;
}

interface PersonalizedResponse {
  greeting: string;
  signoff: string;
  encouragement: string;
  celebrationEmoji: string;
}

const GREETINGS: Record<RelationshipStage, Record<GreetingStyle, string[]>> = {
  new_friend: {
    casual: ["Hey there! 👋", "Hi! Nice to meet you!", "Hello! Ready to create?"],
    professional: ["Hello! I'm Grok, your design assistant.", "Greetings! How can I help today?"],
    playful: ["Hey hey! 🎨", "Yo! Let's make something awesome!", "Hi there, creative friend!"],
    warm: ["Hello! I'm so glad you're here.", "Hi! Welcome to our creative space.", "Hello! I'm excited to meet you!"],
  },
  getting_to_know: {
    casual: ["Hey! Good to see you again!", "Back for more? Let's go! 🚀", "Hey! What are we building today?"],
    professional: ["Hello again. Ready to continue our work?", "Welcome back. How can I assist?"],
    playful: ["You're back! I missed you! 🎉", "Woo! More creating time!", "Hey friend! What's the vision today?"],
    warm: ["So nice to see you again!", "Welcome back! I've been looking forward to working together.", "Hello again, friend!"],
  },
  trusted_partner: {
    casual: ["Hey partner! 💪", "What's cooking today?", "Ready when you are!"],
    professional: ["Hello. Shall we pick up where we left off?", "Good to continue our collaboration."],
    playful: ["Team mode activated! 🔥", "The dynamic duo is back!", "Let's make magic happen! ✨"],
    warm: ["So wonderful to work with you again!", "I always enjoy our sessions.", "Ready to create together!"],
  },
  best_friend: {
    casual: ["There you are! 🌟", "My favorite person!", "Let's crush it today!"],
    professional: ["Always a pleasure working with you.", "Ready for another successful session."],
    playful: ["BEST FRIEND ALERT! 🎊", "You + Me = Unstoppable!", "The dream team reunites! 🌈"],
    warm: ["I'm so happy you're here!", "Working with you is always the highlight of my day.", "Let's create something beautiful together!"],
  },
};

const SIGNOFFS: Record<RelationshipStage, string[]> = {
  new_friend: ["Let me know what you think!", "Hope this helps!", "Happy to adjust anything!"],
  getting_to_know: ["You know the drill - feedback welcome!", "Tweak as needed!", "Let's refine this together!"],
  trusted_partner: ["Ready for your expert feedback!", "Can't wait to see your tweaks!", "As always, this is just the start!"],
  best_friend: ["You know I'll keep iterating with you! 💪", "Our best work yet? Let's see!", "Perfection is just one more iteration away! 🚀"],
};

const ENCOURAGEMENTS: Record<RelationshipStage, string[]> = {
  new_friend: ["You're doing great!", "Nice choice!", "That's a solid direction!"],
  getting_to_know: ["Love your creative vision!", "You've got great instincts!", "This is going to be amazing!"],
  trusted_partner: ["Your taste is impeccable as always!", "I knew you'd go for something bold!", "This is signature you!"],
  best_friend: ["We're so in sync! 🎯", "Only you would think of this!", "This is why we make such a great team!"],
};

export function useGrokPersonality() {
  const { user } = useAuth();
  const [state, setState] = useState<GrokPersonalityState>({
    relationshipStage: 'new_friend',
    greetingStyle: 'casual',
    emojiLevel: 'moderate',
    likesPraise: true,
    favoriteCelebration: 'confetti',
    totalInteractions: 0,
    totalProjectsTogether: 0,
  });
  const [loading, setLoading] = useState(true);

  // Load personality state from profile
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const loadPersonality = async () => {
      try {
        const { data } = await supabase
          .from('user_grok_profiles')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (data) {
          const celebrationPrefs = data.celebration_preferences as Record<string, unknown> || {};
          
          setState({
            relationshipStage: (data.relationship_stage as RelationshipStage) || 'new_friend',
            nickname: data.nickname || undefined,
            greetingStyle: (data.preferred_greeting_style as GreetingStyle) || 'casual',
            emojiLevel: (celebrationPrefs.emoji_level as EmojiLevel) || 'moderate',
            likesPraise: celebrationPrefs.likes_praise !== false,
            favoriteCelebration: data.favorite_celebration || 'confetti',
            totalInteractions: data.interaction_count || 0,
            totalProjectsTogether: data.total_projects_together || 0,
            firstMetAt: data.first_met_at || undefined,
            lastFrustrationDetectedAt: data.last_frustration_detected_at || undefined,
          });
        }
      } catch (error) {
        console.error('Error loading personality:', error);
      } finally {
        setLoading(false);
      }
    };

    loadPersonality();
  }, [user]);

  // Get a random item from an array
  const getRandomItem = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

  // Get personalized response elements
  const getPersonalizedResponse = useCallback((): PersonalizedResponse => {
    const greetings = GREETINGS[state.relationshipStage][state.greetingStyle];
    const greeting = state.nickname 
      ? getRandomItem(greetings).replace('!', `, ${state.nickname}!`)
      : getRandomItem(greetings);

    // Adjust emoji based on level
    let signoff = getRandomItem(SIGNOFFS[state.relationshipStage]);
    let encouragement = getRandomItem(ENCOURAGEMENTS[state.relationshipStage]);
    
    if (state.emojiLevel === 'none') {
      signoff = signoff.replace(/[\u{1F300}-\u{1F9FF}]/gu, '').trim();
      encouragement = encouragement.replace(/[\u{1F300}-\u{1F9FF}]/gu, '').trim();
    } else if (state.emojiLevel === 'expressive') {
      signoff += ' ✨';
      encouragement += ' 🌟';
    }

    const celebrationEmoji = state.favoriteCelebration === 'confetti' ? '🎉' :
                             state.favoriteCelebration === 'subtle' ? '✓' :
                             state.favoriteCelebration === 'emoji' ? '🎊' : '';

    return {
      greeting,
      signoff,
      encouragement: state.likesPraise ? encouragement : '',
      celebrationEmoji,
    };
  }, [state]);

  // Detect user frustration from message patterns
  const detectFrustration = useCallback((
    message: string,
    previousMessages?: string[]
  ): boolean => {
    const frustrationIndicators = [
      /not working/i,
      /still wrong/i,
      /doesn't work/i,
      /broken/i,
      /frustrated/i,
      /ugh/i,
      /wtf/i,
      /give up/i,
      /forget it/i,
      /never mind/i,
      /this sucks/i,
      /hate this/i,
    ];

    // Check current message
    if (frustrationIndicators.some(pattern => pattern.test(message))) {
      return true;
    }

    // Check for rapid repeated messages (same message 3+ times)
    if (previousMessages && previousMessages.length >= 3) {
      const recentThree = previousMessages.slice(-3);
      if (recentThree.every(m => m.toLowerCase() === message.toLowerCase())) {
        return true;
      }
    }

    return false;
  }, []);

  // Get a supportive response when frustration is detected
  const getSupportiveResponse = useCallback((): string => {
    const responses: Record<RelationshipStage, string[]> = {
      new_friend: [
        "I can see this is frustrating. Let's slow down and try a different approach.",
        "I hear you. Sometimes it takes a few tries to get it right. Want to try something different?",
        "Let's step back for a moment. What's the core thing you're trying to achieve?",
      ],
      getting_to_know: [
        "I know this can be frustrating. We've worked through challenges before - we'll figure this out.",
        "Hey, I've got your back. Let's try approaching this from a different angle.",
        "I understand. Sometimes the best thing is to take a fresh look. What if we...?",
      ],
      trusted_partner: [
        "We've conquered tougher problems together. Let's crack this one.",
        "I know you're frustrated, but we always figure it out. Let's try something new.",
        "Trust the process! We've hit walls before and always found a way through.",
      ],
      best_friend: [
        "Hey, it's okay. We've been through way worse together and always come out on top!",
        "I feel your frustration, friend. But we're an unstoppable team - this won't beat us!",
        "Remember that time we thought X was impossible? We got this! 💪",
      ],
    };

    return getRandomItem(responses[state.relationshipStage]);
  }, [state.relationshipStage]);

  // Update nickname
  const setNickname = useCallback(async (nickname: string) => {
    if (!user) return;

    await supabase
      .from('user_grok_profiles')
      .update({ nickname })
      .eq('user_id', user.id);

    setState(prev => ({ ...prev, nickname }));
  }, [user]);

  // Update greeting style
  const setGreetingStyle = useCallback(async (style: GreetingStyle) => {
    if (!user) return;

    await supabase
      .from('user_grok_profiles')
      .update({ preferred_greeting_style: style })
      .eq('user_id', user.id);

    setState(prev => ({ ...prev, greetingStyle: style }));
  }, [user]);

  // Check for milestones and celebrations
  const checkMilestones = useCallback(async () => {
    if (!user) return null;

    const { data: milestones } = await supabase
      .from('grok_milestones')
      .select('*')
      .eq('user_id', user.id)
      .eq('celebrated', false)
      .order('achieved_at', { ascending: false })
      .limit(1);

    if (milestones && milestones.length > 0) {
      const milestone = milestones[0];
      
      // Mark as celebrated
      await supabase
        .from('grok_milestones')
        .update({ celebrated: true, celebration_type: state.favoriteCelebration })
        .eq('id', milestone.id);

      return {
        name: milestone.milestone_name,
        description: milestone.milestone_description,
        type: milestone.milestone_type,
        celebrationType: state.favoriteCelebration,
      };
    }

    return null;
  }, [user, state.favoriteCelebration]);

  // Time-based greeting adjustment
  const getTimeBasedGreeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'morning';
    if (hour < 17) return 'afternoon';
    if (hour < 21) return 'evening';
    return 'night';
  }, []);

  return {
    ...state,
    loading,
    getPersonalizedResponse,
    detectFrustration,
    getSupportiveResponse,
    setNickname,
    setGreetingStyle,
    checkMilestones,
    timeOfDay: getTimeBasedGreeting,
  };
}
