import { useEffect, useState, useMemo } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

type HealthStatus = "healthy" | "struggling" | "stuck";

interface HealthAnalysis {
  status: HealthStatus;
  frustrationScore: number;
  suggestions: string[];
  shouldOfferRecovery: boolean;
}

const FRUSTRATION_KEYWORDS = [
  "not working",
  "still wrong",
  "that's not",
  "no,",
  "wrong",
  "broken",
  "doesn't work",
  "try again",
  "same error",
  "still broken",
  "nope",
  "incorrect",
  "failed",
  "this is wrong",
  "that's wrong",
  "still not",
  "keeps breaking",
  "not what i",
  "that's not what",
  "start over",
  "frustrated",
  "ugh",
  "this sucks",
  "waste of time",
  "going in circles",
];

const REPETITION_THRESHOLD = 3;

export function useProjectHealth(messages: Message[]): HealthAnalysis {
  const analysis = useMemo(() => {
    if (messages.length < 4) {
      return {
        status: "healthy" as HealthStatus,
        frustrationScore: 0,
        suggestions: [],
        shouldOfferRecovery: false,
      };
    }

    const recentMessages = messages.slice(-12);
    const userMessages = recentMessages.filter((m) => m.role === "user");

    // 1. Check for frustration keywords
    let frustrationCount = 0;
    for (const msg of userMessages) {
      const lowerContent = msg.content.toLowerCase();
      for (const keyword of FRUSTRATION_KEYWORDS) {
        if (lowerContent.includes(keyword)) {
          frustrationCount++;
          break; // Count each message only once
        }
      }
    }

    // 2. Check for repetitive messages (similar content repeated)
    const messageSimilarity = new Map<string, number>();
    for (const msg of userMessages) {
      // Normalize the message for comparison
      const normalized = msg.content
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, "")
        .trim()
        .substring(0, 50);
      
      messageSimilarity.set(normalized, (messageSimilarity.get(normalized) || 0) + 1);
    }

    const repetitionCount = Array.from(messageSimilarity.values()).filter(
      (count) => count >= REPETITION_THRESHOLD
    ).length;

    // 3. Check for very short frustrated responses
    const shortFrustratedResponses = userMessages.filter(
      (m) =>
        m.content.length < 30 &&
        (m.content.toLowerCase().startsWith("no") ||
          m.content.toLowerCase().includes("wrong") ||
          m.content.toLowerCase().includes("still"))
    ).length;

    // Calculate frustration score (0-10)
    const frustrationScore = Math.min(
      10,
      frustrationCount * 2 + repetitionCount * 3 + shortFrustratedResponses * 1.5
    );

    // Determine status
    let status: HealthStatus = "healthy";
    if (frustrationScore >= 6) {
      status = "stuck";
    } else if (frustrationScore >= 3) {
      status = "struggling";
    }

    // Generate suggestions based on status
    const suggestions: string[] = [];
    if (status === "stuck") {
      suggestions.push("Start fresh with a simpler approach");
      suggestions.push("Focus on just one feature first");
      suggestions.push("Let's talk through what's not working");
    } else if (status === "struggling") {
      suggestions.push("Try breaking this into smaller steps");
      suggestions.push("Review what we have so far");
    }

    return {
      status,
      frustrationScore,
      suggestions,
      shouldOfferRecovery: status === "stuck" || (status === "struggling" && frustrationScore >= 4),
    };
  }, [messages]);

  return analysis;
}

// Generate a recovery message for Grok to use
export function generateRecoveryPrompt(analysis: HealthAnalysis): string {
  if (!analysis.shouldOfferRecovery) return "";

  return `
[SYSTEM NOTE: User frustration detected (score: ${analysis.frustrationScore}/10). 
Please acknowledge this empathetically and proactively offer to:
1. 🔄 Start fresh with a cleaner approach
2. 📋 Review and simplify what we have
3. 🎯 Focus on core features first
4. 💬 Discuss what's not working

Be understanding and solution-oriented. Don't mention the frustration score.]
`;
}
