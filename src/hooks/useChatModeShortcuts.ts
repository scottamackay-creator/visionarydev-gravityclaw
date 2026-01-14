import { useEffect, useCallback, useState, createElement } from "react";
import { toast } from "sonner";
import { Lightbulb, Hammer } from "lucide-react";
import type { ChatMode } from "@/components/chat/ChatModeToggle";

interface UseChatModeShortcutsOptions {
  mode: ChatMode;
  onModeChange: (mode: ChatMode) => void;
  onOpenRewind?: () => void;
  enabled?: boolean;
}

export function useChatModeShortcuts({
  mode,
  onModeChange,
  onOpenRewind,
  enabled = true,
}: UseChatModeShortcutsOptions) {
  const [pulseToggle, setPulseToggle] = useState(false);

  const triggerPulse = useCallback(() => {
    setPulseToggle(true);
    setTimeout(() => setPulseToggle(false), 100);
  }, []);

  const showModeToast = useCallback((newMode: ChatMode) => {
    if (newMode === "chat") {
      toast("Brainstorm Mode", {
        description: "Discuss ideas without generating code",
        icon: createElement(Lightbulb, { className: "w-4 h-4 text-amber-500" }),
      });
    } else {
      toast("Create Mode", {
        description: "Ready to generate code",
        icon: createElement(Hammer, { className: "w-4 h-4 text-primary" }),
      });
    }
  }, []);

  const toggleMode = useCallback(() => {
    const newMode = mode === "chat" ? "create" : "chat";
    onModeChange(newMode);
    showModeToast(newMode);
    triggerPulse();
  }, [mode, onModeChange, showModeToast, triggerPulse]);

  const switchToChat = useCallback(() => {
    if (mode !== "chat") {
      onModeChange("chat");
      showModeToast("chat");
      triggerPulse();
    }
  }, [mode, onModeChange, showModeToast, triggerPulse]);

  const switchToCreate = useCallback(() => {
    if (mode !== "create") {
      onModeChange("create");
      showModeToast("create");
      triggerPulse();
    }
  }, [mode, onModeChange, showModeToast, triggerPulse]);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      const isShift = e.shiftKey;

      // Cmd/Ctrl + Shift + M - Toggle mode
      if (isMod && isShift && e.key.toLowerCase() === "m") {
        e.preventDefault();
        toggleMode();
        return;
      }

      // Cmd/Ctrl + Shift + C - Switch to Create mode
      if (isMod && isShift && e.key.toLowerCase() === "c") {
        e.preventDefault();
        switchToCreate();
        return;
      }

      // Cmd/Ctrl + Shift + B - Switch to Brainstorm mode
      if (isMod && isShift && e.key.toLowerCase() === "b") {
        e.preventDefault();
        switchToChat();
        return;
      }

      // Cmd/Ctrl + Shift + R - Open Rewind panel
      if (isMod && isShift && e.key.toLowerCase() === "r" && onOpenRewind) {
        e.preventDefault();
        onOpenRewind();
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, toggleMode, switchToChat, switchToCreate, onOpenRewind]);

  return {
    pulseToggle,
    toggleMode,
    switchToChat,
    switchToCreate,
    showModeToast,
  };
}
