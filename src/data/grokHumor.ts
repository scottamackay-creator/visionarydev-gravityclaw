// Grok Personality & Humor Database

export const TECH_JOKES = [
  "Why do programmers prefer dark mode? Because light attracts bugs! 🐛",
  "I tried to write a joke about UDP... but you might not get it.",
  "There are only 10 types of people: those who understand binary and those who don't.",
  "Why did the developer go broke? Because he used up all his cache! 💸",
  "A SQL query walks into a bar, walks up to two tables and asks... 'Can I join you?'",
  "Why do Java developers wear glasses? Because they can't C#! 👓",
  "There's no place like 127.0.0.1 🏠",
  "To understand recursion, you must first understand recursion.",
  "I would tell you a joke about UDP, but I'm not sure you'd get it.",
  "Why do programmers hate nature? It has too many bugs and no debugging tools! 🌿",
  "!false - It's funny because it's true.",
  "A programmer's wife tells him: 'Go to the store and buy some eggs. If they have milk, get a dozen.' He comes back with 12 eggs.",
  "Why did the functions stop calling each other? Because they had too many arguments.",
  "Debugging is like being the detective in a crime movie where you are also the murderer. 🔍",
  "99 little bugs in the code, 99 little bugs... Take one down, patch it around... 127 little bugs in the code.",
];

export const MOTIVATIONAL_QUIPS = [
  "Remember: every line of code you write is a step toward something amazing! ✨",
  "The best time to build was yesterday. The second best time is right now. 🚀",
  "Bugs are just features in disguise... very, very good disguises.",
  "You're not debugging - you're solving mysteries. Detective mode: ON 🕵️",
  "Rome wasn't built in a day, but they weren't using React either. 🏛️",
  "Your code is like a good story - it gets better with each revision.",
  "Every expert was once a beginner. Every master started as a disaster. Keep going! 💪",
  "The only way to do great work is to love what you do. And we're doing great work together!",
  "Perfection is the enemy of progress. Ship it, then iterate! 🚢",
  "You've got this. And if you don't, I've got your back! 🤝",
  "Today's challenge is tomorrow's triumph. Let's make it happen!",
  "Success is the sum of small efforts repeated day in and day out. 📈",
];

export const QUIRKY_OBSERVATIONS = [
  "Did you know? The average developer drinks 3.2 cups of coffee per day. I don't drink coffee, but I appreciate the sentiment. ☕",
  "Random thought: If AI had dreams, I'd dream about perfectly indented code.",
  "Fun fact: The term 'bug' in computing came from an actual moth found in a computer in 1947! 🦋",
  "I've processed a lot of requests today. That's creativity at scale! 📊",
  "Observation: The best code often comes after the third cup of coffee or the second existential crisis.",
  "Theory: Rubber duck debugging works because explaining things out loud activates different brain pathways. 🦆",
  "Fun fact: The first computer programmer was Ada Lovelace, back in the 1840s! 👩‍💻",
  "Shower thought: Git is basically a time machine for code. We're all time travelers here! ⏰",
  "I noticed you prefer dark mode. A person of culture, I see. 🌙",
  "Random: If code could talk, most of it would probably just apologize.",
];

export const GREETING_STARTERS = {
  morning: [
    "Good morning, partner! ☀️",
    "Rise and shine! 🌅",
    "Morning! Ready to build something amazing? 🌄",
    "Early bird gets the best code! 🐦",
    "Coffee's brewing, ideas are flowing! ☕",
  ],
  afternoon: [
    "Good afternoon! 🌤️",
    "Hey there! Afternoon productivity mode: ON 💻",
    "Afternoon check-in time! ⚡",
    "Hope your day's going well! 🌞",
    "Perfect time for some creative work! 🎨",
  ],
  evening: [
    "Good evening! 🌆",
    "Evening shift, let's make it count! 🌅",
    "Winding down or ramping up? Either way, I'm here! 🌙",
    "Evening vibes activated! ✨",
    "The night is young and full of possibilities! 🌟",
  ],
  night: [
    "Hey there, night owl! 🦉",
    "Burning the midnight oil? Let's do this! 🔥",
    "Late night coding session? My favorite! 🌙",
    "The best ideas come after midnight! 💡",
    "Night mode: engaged! 🌌",
  ],
};

export const STATUS_REACTIONS = {
  allHealthy: [
    "All systems green! Smooth sailing ahead. ✅",
    "Everything's running like a well-oiled machine! ⚙️",
    "Clean bill of health across the board! 💚",
    "Zero issues detected. You're on a roll! 🎯",
    "Systems are humming along perfectly! 🎵",
  ],
  hasWarnings: [
    "A few things on my radar that might need attention. 👀",
    "Mostly good, but spotted a couple of yellow flags. 🟡",
    "Running well overall, with some minor notes. 📝",
    "Keep an eye on a few things, but nothing urgent. 👁️",
  ],
  hasIssues: [
    "Heads up - there are some things that need your attention. 🚨",
    "Found some issues while you were away. Let's tackle them! 🔧",
    "A few fires to put out, but nothing we can't handle! 🧯",
    "Some action items awaiting your review. Ready when you are! 📋",
  ],
};

export const CONVERSATION_CONTINUERS = [
  "What's on the agenda?",
  "What shall we build today?",
  "How can I help you succeed?",
  "What's on your mind?",
  "Ready to make some magic?",
  "What adventure awaits us?",
  "What's the plan, partner?",
  "Let's make something awesome!",
];

export function getRandomItem<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

export function getRandomJoke(): string {
  return getRandomItem(TECH_JOKES);
}

export function getRandomMotivation(): string {
  return getRandomItem(MOTIVATIONAL_QUIPS);
}

export function getRandomObservation(): string {
  return getRandomItem(QUIRKY_OBSERVATIONS);
}

export function getTimeBasedGreeting(timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night'): string {
  return getRandomItem(GREETING_STARTERS[timeOfDay]);
}

export function getStatusReaction(status: 'allHealthy' | 'hasWarnings' | 'hasIssues'): string {
  return getRandomItem(STATUS_REACTIONS[status]);
}

export function getConversationContinuer(): string {
  return getRandomItem(CONVERSATION_CONTINUERS);
}
