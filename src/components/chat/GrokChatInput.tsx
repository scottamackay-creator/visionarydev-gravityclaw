import { useState, useRef, useEffect } from "react";
import { Send, Mic, MicOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface GrokChatInputProps {
  onSend: (message: string) => void;
  isLoading?: boolean;
  placeholder?: string;
}

export function GrokChatInput({ onSend, isLoading, placeholder = "Describe what you want to build..." }: GrokChatInputProps) {
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [input]);

  // Initialize speech recognition
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognitionClass = win.SpeechRecognition || win.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognitionClass();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join("");
        setInput(transcript);
      };

      recognitionRef.current.onerror = (event: any) => {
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

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (trimmed && !isLoading) {
      onSend(trimmed);
      setInput("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSubmit();
    }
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
    <div className="relative flex items-end gap-2 p-3 sm:p-4 bg-card/50 border-t border-border backdrop-blur-sm">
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
        
        {/* Character count - hidden on very small screens */}
        <div className="absolute bottom-2 right-2 text-xs text-muted-foreground hidden sm:block">
          {input.length > 0 && `${input.length} chars`}
        </div>
      </div>

      {/* Voice button - slightly smaller on mobile */}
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

      {/* Keyboard hint - hidden on mobile */}
      <div className="absolute -top-6 right-4 text-xs text-muted-foreground hidden md:block">
        Press <kbd className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-xs">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-xs">Enter</kbd> to send
      </div>
    </div>
  );
}

