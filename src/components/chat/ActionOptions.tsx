import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ActionOption {
  emoji: string;
  text: string;
  action: string;
}

interface ActionOptionsProps {
  options: ActionOption[];
  onSelect: (action: string) => void;
  disabled?: boolean;
}

export function ActionOptions({ options, onSelect, disabled }: ActionOptionsProps) {
  if (options.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 mt-4 p-3 bg-muted/30 rounded-lg border border-border/50">
      <p className="w-full text-xs text-muted-foreground mb-1 font-medium">
        Quick actions:
      </p>
      {options.map((option, idx) => (
        <Button
          key={idx}
          variant="outline"
          size="sm"
          onClick={() => onSelect(option.action)}
          disabled={disabled}
          className={cn(
            "gap-2 hover:bg-primary/10 hover:border-primary/50 transition-all",
            "text-xs py-1 h-auto"
          )}
        >
          <span>{option.emoji}</span>
          <span>{option.text}</span>
        </Button>
      ))}
    </div>
  );
}

// Utility function to parse action options from message content
export function parseActionOptions(content: string): {
  cleanContent: string;
  options: ActionOption[];
} {
  // Look for the options section at the end of the message
  const optionsPatterns = [
    /\*\*What would you like to do next\?\*\*\s*\n([\s\S]*?)$/i,
    /\*\*What's next\?\*\*\s*\n([\s\S]*?)$/i,
    /\*\*Next steps:\*\*\s*\n([\s\S]*?)$/i,
    /\*\*Options:\*\*\s*\n([\s\S]*?)$/i,
    /\*\*Choose an option:\*\*\s*\n([\s\S]*?)$/i,
  ];

  let optionsMatch: RegExpMatchArray | null = null;
  let matchedPattern = "";

  for (const pattern of optionsPatterns) {
    const match = content.match(pattern);
    if (match) {
      optionsMatch = match;
      matchedPattern = match[0];
      break;
    }
  }

  if (!optionsMatch) {
    return { cleanContent: content, options: [] };
  }

  const optionsText = optionsMatch[1];
  const options: ActionOption[] = [];

  // Parse numbered list items with optional emojis
  // Format: 1. 🎨 Customize the colors → or 1. Customize the colors
  const lines = optionsText.split("\n").filter((line) => line.trim());

  for (const line of lines) {
    // Match patterns like: "1. 🎨 Customize colors" or "1. Customize colors"
    const match = line.match(/^\d+\.\s*(\p{Emoji}+)?\s*(.+)$/u);
    if (match) {
      const emoji = match[1] || "▶️";
      const text = match[2].trim();
      options.push({
        emoji: emoji.trim(),
        text,
        action: text, // The text becomes the action to send
      });
    }
  }

  // Remove the options section from content
  const cleanContent = content.replace(matchedPattern, "").trim();

  return { cleanContent, options };
}
