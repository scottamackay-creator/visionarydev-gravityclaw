import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Mic, MicOff, Loader2, Command } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { SlashCommandSuggestions } from "./SlashCommandSuggestions";
import { CommandPalette } from "./CommandPalette";
import { KeyboardShortcutsHelp } from "./KeyboardShortcutsHelp";
import { parseSlashCommand, commandToPrompt } from "@/utils/slashCommands";

interface GrokChatInputProps {
  onSend: (message: string) => void;
  isLoading?: boolean;
  placeholder?: string;
  recentCommands?: string[];
  favoriteCommands?: string[];
  onCommandUsed?: (command: string) => void;
}

export function GrokChatInput({ 
  onSend, 
  isLoading, 
  placeholder = "Describe what you want to build...",
  recentCommands = [],
  favoriteCommands = [],
  onCommandUsed,
}: GrokChatInputProps) {
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const [showPalette, setShowPalette] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  // Check if input is a partial slash command
  const isPartialCommand = input.startsWith('/') && !input.includes(' ');

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [input]);

  // Show/hide suggestions based on input
  useEffect(() => {
    setShowSuggestions(isPartialCommand);
  }, [isPartialCommand]);

  // Initialize speech recognition
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognitionClass = win.SpeechRecognition || win.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognitionClass();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event: unknown) => {
        const speechEvent = event as { results: { [key: number]: { transcript: string }[] } };
        const transcript = Array.from(Object.values(speechEvent.results))
          .map((result) => result[0].transcript)
          .join("");
        setInput(transcript);
      };

      recognitionRef.current.onerror = (event: { error: string }) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
        toast.error("Voice input error. Please try again.");
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // ? for help
      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
          return;
        }
        e.preventDefault();
        setShowShortcuts(true);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleSubmit = useCallback(() => {
    const trimmed = input.trim();
    if (trimmed && !isLoading) {
      // Check if it's a slash command
      const parsed = parseSlashCommand(trimmed);
      
      if (parsed) {
        // Track command usage
        onCommandUsed?.(parsed.command);
        
        // Convert to enhanced prompt
        const enhancedPrompt = commandToPrompt(parsed);
        onSend(enhancedPrompt);
      } else {
        onSend(trimmed);
      }
      
      setInput("");
      setShowSuggestions(false);
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  }, [input, isLoading, onSend, onCommandUsed]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Send message with Ctrl/Cmd + Enter
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSubmit();
      return;
    }

    // Handle slash command suggestions navigation
    if (showSuggestions) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSuggestionIndex(prev => prev + 1);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSuggestionIndex(prev => Math.max(0, prev - 1));
        return;
      }
      if (e.key === "Tab" || e.key === "Enter") {
        e.preventDefault();
        // Selection is handled by the suggestions component
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setShowSuggestions(false);
        return;
      }
    }
  };

  const handleSelectCommand = (command: string) => {
    setInput(command);
    setShowSuggestions(false);
    textareaRef.current?.focus();
  };

  const toggleVoice = () => {
    if (!recognitionRef.current) {
      toast.error("Voice input is not supported in your browser.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
      toast.info("Listening... Speak now.");
    }
  };

  return (
    <>
      <div className="relative flex items-end gap-2 p-3 sm:p-4 bg-card/50 border-t border-border backdrop-blur-sm">
        {/* Slash command suggestions */}
        <SlashCommandSuggestions
          input={input}
          onSelect={handleSelectCommand}
          visible={showSuggestions}
          selectedIndex={suggestionIndex}
          onSelectedIndexChange={setSuggestionIndex}
        />

        <div className="flex-1 relative min-w-0">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={isLoading}
            className={cn(
              "min-h-[48px] max-h-[150px] sm:max-h-[200px] resize-none pr-12 sm:pr-24 text-base",
              "bg-background/80 border-border/50 focus:border-primary/50",
              "transition-all duration-200 touch-manipulation"
            )}
            rows={1}
          />
          
          {/* Character count and slash hint */}
          <div className="absolute bottom-2 right-2 text-xs text-muted-foreground hidden sm:flex items-center gap-2">
            {input.length === 0 && (
              <span className="text-muted-foreground/50">
                Type <kbd className="px-1 py-0.5 bg-muted rounded text-[10px]">/</kbd> for commands
              </span>
            )}
            {input.length > 0 && `${input.length} chars`}
          </div>
        </div>

        {/* Command palette button */}
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setShowPalette(true)}
          disabled={isLoading}
          className="h-12 w-12 shrink-0 hidden sm:flex"
          title="Command Palette (Ctrl+K)"
        >
          <Command className="h-5 w-5" />
        </Button>

        {/* Voice button */}
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={toggleVoice}
          disabled={isLoading}
          className={cn(
            "h-12 w-12 shrink-0 transition-all touch-manipulation",
            isListening && "bg-destructive/20 border-destructive text-destructive animate-pulse"
          )}
        >
          {isListening ? (
            <MicOff className="h-5 w-5" />
          ) : (
            <Mic className="h-5 w-5" />
          )}
        </Button>

        {/* Send button */}
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={!input.trim() || isLoading}
          className="h-12 px-4 sm:px-6 shrink-0 glow-primary touch-manipulation"
        >
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <>
              <Send className="h-5 w-5" />
              <span className="hidden sm:inline ml-2">Send</span>
            </>
          )}
        </Button>

        {/* Keyboard hints */}
        <div className="absolute -top-6 right-4 text-xs text-muted-foreground hidden md:flex items-center gap-3">
          <span>
            <kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px]">Ctrl</kbd>+<kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px]">K</kbd> commands
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px]">Ctrl</kbd>+<kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px]">Enter</kbd> send
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded bg-muted text-[10px]">?</kbd> help
          </span>
        </div>
      </div>

      {/* Command Palette Modal */}
      <CommandPalette
        open={showPalette}
        onOpenChange={setShowPalette}
        onSelectCommand={handleSelectCommand}
        recentCommands={recentCommands}
        favoriteCommands={favoriteCommands}
      />

      {/* Keyboard Shortcuts Help */}
      <KeyboardShortcutsHelp
        open={showShortcuts}
        onOpenChange={setShowShortcuts}
      />
    </>
  );
}
