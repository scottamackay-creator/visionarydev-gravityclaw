import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Mic, MicOff, Loader2, Command, Image, X, Radio, MoreHorizontal, Keyboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { SlashCommandSuggestions } from "./SlashCommandSuggestions";
import { CommandPalette } from "./CommandPalette";
import { KeyboardShortcutsHelp } from "./KeyboardShortcutsHelp";
import { InlineSuggestions } from "./InlineSuggestions";
import { CloneResultPanel } from "./CloneResultPanel";
import { VoiceCommandOverlay } from "@/components/voice/VoiceCommandOverlay";
import { ModelSelector, AVAILABLE_MODELS } from "./ModelSelector";
import { parseSlashCommand, commandToPrompt } from "@/utils/slashCommands";
import { supabase } from "@/integrations/supabase/client";
import { useVoiceWakeWord } from "@/hooks/useVoiceWakeWord";
import { useVoiceCommands } from "@/hooks/useVoiceCommands";
import { useCloneWebsite } from "@/hooks/useCloneWebsite";

interface GrokChatInputProps {
  onSend: (message: string, imageData?: string, model?: string) => void;
  isLoading?: boolean;
  placeholder?: string;
  recentCommands?: string[];
  favoriteCommands?: string[];
  onCommandUsed?: (command: string) => void;
  currentContent?: string;
  showInlineSuggestions?: boolean;
  onCloneApply?: (code: string) => void;
  showModelSelector?: boolean;
  defaultModel?: string;
}

export function GrokChatInput({ 
  onSend, 
  isLoading, 
  placeholder = "Describe what you want to build...",
  recentCommands = [],
  favoriteCommands = [],
  onCommandUsed,
  currentContent = "",
  showInlineSuggestions = true,
  onCloneApply,
  showModelSelector = true,
  defaultModel = 'xai/grok-4-fast',
}: GrokChatInputProps) {
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const [showPalette, setShowPalette] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [showCloneResult, setShowCloneResult] = useState(false);
  const [selectedModel, setSelectedModel] = useState(defaultModel);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  
  // Clone website hook
  const {
    isCloning,
    result: cloneResult,
    currentOriginality,
    changesApplied,
    cloneWebsite,
    recordChange,
    reset: resetClone,
  } = useCloneWebsite();

  // Voice wake word hook
  const {
    isWakeWordMode,
    isActivated: isWakeWordActivated,
    toggleWakeWordMode,
    deactivate: deactivateWakeWord,
  } = useVoiceWakeWord({
    wakeWord: 'hey gabriel',
    onWakeWordDetected: () => {
      toast.success("Hey Gabriel! I'm listening...", { icon: '🎤' });
    },
    onTranscript: (transcript) => {
      // Try to process as voice command first
      const wasCommand = processCommand(transcript);
      if (!wasCommand) {
        setInput(prev => prev ? `${prev} ${transcript}` : transcript);
      }
    },
  });

  // Voice commands hook
  const { processCommand } = useVoiceCommands();

  // Handle image upload
  const handleImageUpload = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error("Please upload an image file");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be less than 10MB");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedImage(reader.result as string);
      toast.success("Image uploaded! Describe what you want.");
    };
    reader.readAsDataURL(file);
  }, []);

  // Handle paste for images
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) handleImageUpload(file);
          break;
        }
      }
    };

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [handleImageUpload]);

  // Check if input is a partial slash command
  const isPartialCommand = input.startsWith('/') && !input.includes(' ');

  // Auto-resize textarea with better scaling
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      const scrollHeight = textareaRef.current.scrollHeight;
      // Min 60px (~2 lines), max 200px (~8 lines) for comfortable multi-line editing
      const newHeight = Math.min(Math.max(scrollHeight, 60), 200);
      textareaRef.current.style.height = newHeight + "px";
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
      
      // Ctrl/Cmd+K for command palette
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setShowPalette(true);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleSubmit = useCallback(async () => {
    const trimmed = input.trim();
    if ((!trimmed && !uploadedImage) || isLoading || isCloning) return;

    // If there's an uploaded image, analyze it first
    if (uploadedImage) {
      setIsAnalyzingImage(true);
      try {
        const { data, error } = await supabase.functions.invoke('grok-vision', {
          body: {
            image: uploadedImage,
            instruction: trimmed || "Analyze this design and describe how to recreate it.",
          },
        });

        if (error) throw error;

        // Send the analysis result as the message
        const imagePrompt = `[IMAGE ANALYSIS]\n${data.description}\n\nUser request: ${trimmed || "Recreate this design"}`;
        onSend(imagePrompt, uploadedImage, selectedModel);
        setUploadedImage(null);
      } catch (err) {
        toast.error("Failed to analyze image. Please try again.");
        console.error("Vision error:", err);
      } finally {
        setIsAnalyzingImage(false);
      }
    } else {
      // Check for /clone command specifically
      const cloneMatch = trimmed.match(/^\/clone\s+(.+)$/i);
      if (cloneMatch) {
        const url = cloneMatch[1].trim();
        onCommandUsed?.('clone');
        toast.info(`Cloning ${url}...`, { icon: '🔍' });
        
        const result = await cloneWebsite(url);
        if (result) {
          setShowCloneResult(true);
        }
        setInput("");
        setShowSuggestions(false);
        return;
      }
      
      // Regular text flow
      const parsed = parseSlashCommand(trimmed);
      
      if (parsed) {
        onCommandUsed?.(parsed.command);
        const enhancedPrompt = commandToPrompt(parsed);
        onSend(enhancedPrompt, undefined, selectedModel);
      } else {
        onSend(trimmed, undefined, selectedModel);
      }
    }
    
    setInput("");
    setShowSuggestions(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = "60px";
    }
  }, [input, isLoading, isCloning, uploadedImage, onSend, onCommandUsed, cloneWebsite, selectedModel]);

  const handleSuggestionSelect = useCallback((command: string) => {
    setInput(command);
    textareaRef.current?.focus();
  }, []);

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
      <div className="relative flex flex-col gap-2 p-3 bg-card/50 border-t border-border backdrop-blur-sm">
        {/* Inline suggestions */}
        {showInlineSuggestions && !uploadedImage && (
          <InlineSuggestions
            currentInput={input}
            currentContent={currentContent}
            onSuggestionSelect={handleSuggestionSelect}
          />
        )}

        {/* Uploaded image preview */}
        {uploadedImage && (
          <div className="relative inline-block mb-2">
            <img 
              src={uploadedImage} 
              alt="Upload preview" 
              className="max-h-24 rounded-lg border border-border"
            />
            <Button
              variant="destructive"
              size="icon"
              className="absolute -top-2 -right-2 h-5 w-5"
              onClick={() => setUploadedImage(null)}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}

        <div className="flex items-end gap-2 w-full">
          {/* Slash command suggestions */}
          <SlashCommandSuggestions
            input={input}
            onSelect={handleSelectCommand}
            visible={showSuggestions}
            selectedIndex={suggestionIndex}
            onSelectedIndexChange={setSuggestionIndex}
          />

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleImageUpload(file);
              e.target.value = '';
            }}
          />

          {/* Tools dropdown - all utilities in one place */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={isLoading || isAnalyzingImage}
                className="h-10 w-10 shrink-0"
                title="Tools"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 bg-popover">
              <DropdownMenuItem onClick={() => fileInputRef.current?.click()} className="gap-2">
                <Image className="h-4 w-4" />
                Upload Image
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowPalette(true)} className="gap-2">
                <Command className="h-4 w-4" />
                Command Palette
                <span className="ml-auto text-xs text-muted-foreground">⌘K</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => {
                  toggleWakeWordMode();
                  toast.info(isWakeWordMode ? "Wake word disabled" : "Say 'Hey Gabriel' to activate");
                }}
                className={cn("gap-2", isWakeWordMode && "text-primary")}
              >
                <Radio className={cn("h-4 w-4", isWakeWordActivated && "animate-pulse")} />
                Wake Word {isWakeWordMode ? "On" : "Off"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={toggleVoice} className={cn("gap-2", isListening && "text-destructive")}>
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {isListening ? "Stop Listening" : "Voice Input"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setShowShortcuts(true)} className="gap-2">
                <Keyboard className="h-4 w-4" />
                Keyboard Shortcuts
                <span className="ml-auto text-xs text-muted-foreground">?</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Textarea - larger and auto-scaling */}
          <div className="flex-1 relative min-w-0 overflow-hidden">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={uploadedImage ? "Describe what you want from this design..." : placeholder}
              disabled={isLoading || isAnalyzingImage}
              className={cn(
                "w-full min-h-[60px] max-h-[200px] resize-none text-sm leading-relaxed",
                "bg-background/80 border-border/50 focus:border-primary/50",
                "transition-all duration-200 touch-manipulation py-3 px-3"
              )}
              rows={2}
            />
            
            {/* Slash hint - inline */}
            {input.length === 0 && !uploadedImage && (
              <div className="absolute bottom-2 right-2 text-[10px] text-muted-foreground/50 hidden sm:block">
                Type <kbd className="px-1 py-0.5 bg-muted rounded text-[9px]">/</kbd> for commands
              </div>
            )}
          </div>

          {/* Model Selector */}
          {showModelSelector && (
            <ModelSelector
              value={selectedModel}
              onChange={setSelectedModel}
              compact
            />
          )}

          {/* Send button - compact */}
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={(!input.trim() && !uploadedImage) || isLoading || isAnalyzingImage}
            size="icon"
            className="h-10 w-10 shrink-0 glow-primary touch-manipulation"
          >
            {isLoading || isAnalyzingImage ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Minimal keyboard hint */}
        <div className="flex justify-end text-[10px] text-muted-foreground/60 hidden md:block">
          <kbd className="px-1 py-0.5 rounded bg-muted/50">Ctrl</kbd>+<kbd className="px-1 py-0.5 rounded bg-muted/50">Enter</kbd> to send
        </div>
      </div>

      {/* Command Palette Modal */}
      <CommandPalette
        open={showPalette}
        onOpenChange={setShowPalette}
        onSelectCommand={handleSuggestionSelect}
        recentCommands={recentCommands}
        favoriteCommands={favoriteCommands}
      />

      {/* Keyboard Shortcuts Help */}
      <KeyboardShortcutsHelp
        open={showShortcuts}
        onOpenChange={setShowShortcuts}
      />

      {/* Clone Result Panel */}
      {cloneResult && showCloneResult && (
        <CloneResultPanel
          result={cloneResult}
          currentOriginality={currentOriginality}
          changesApplied={changesApplied}
          onRecordChange={recordChange}
          onApplyCode={(code) => {
            if (onCloneApply) {
              onCloneApply(code);
            } else {
              onSend(`Apply this cloned structure:\n\`\`\`html\n${code}\n\`\`\``);
            }
            setShowCloneResult(false);
            resetClone();
          }}
          onClose={() => {
            setShowCloneResult(false);
            resetClone();
          }}
        />
      )}

      {/* Voice Command Overlay */}
      {isWakeWordActivated && (
        <VoiceCommandOverlay
          isListening={true}
          isActivated={isWakeWordActivated}
          transcript=""
          onClose={deactivateWakeWord}
          onCommand={(cmd) => {
            const wasProcessed = processCommand(cmd);
            if (!wasProcessed) {
              setInput(cmd);
            }
          }}
        />
      )}
    </>
  );
}