import { useCallback } from "react";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import type { ChatMode } from "@/components/chat/ChatModeToggle";

interface VoiceModeCommand {
  patterns: RegExp[];
  action: "switch-chat" | "switch-create" | "toggle" | "open-rewind" | "speak-changes";
  response: string;
}

const VOICE_MODE_COMMANDS: VoiceModeCommand[] = [
  // Switch to Chat/Brainstorm mode
  {
    patterns: [
      /switch to (?:chat|brainstorm) mode/i,
      /brainstorm mode/i,
      /let'?s brainstorm/i,
      /let'?s think/i,
      /think it through/i,
      /planning mode/i,
      /idea mode/i,
    ],
    action: "switch-chat",
    response: "Switching to brainstorm mode. Let's think this through together.",
  },
  // Switch to Create/Build mode
  {
    patterns: [
      /switch to (?:create|build) mode/i,
      /create mode/i,
      /build mode/i,
      /let'?s build/i,
      /let'?s code/i,
      /time to (?:build|code)/i,
      /start building/i,
      /start coding/i,
    ],
    action: "switch-create",
    response: "Create mode activated. Ready to build!",
  },
  // Toggle mode
  {
    patterns: [
      /toggle mode/i,
      /switch modes?/i,
      /change mode/i,
    ],
    action: "toggle",
    response: "", // Dynamic based on new mode
  },
  // Open rewind/undo panel
  {
    patterns: [
      /undo (?:that|it|last|the last)/i,
      /undo last change/i,
      /go back/i,
      /revert (?:that|it|changes?)/i,
      /show (?:undo|changes|history)/i,
      /what did you change/i,
      /open rewind/i,
    ],
    action: "open-rewind",
    response: "Here are your recent changes.",
  },
  // Speak changes
  {
    patterns: [
      /speak changes/i,
      /read changes/i,
      /tell me what changed/i,
      /describe (?:the )?changes/i,
    ],
    action: "speak-changes",
    response: "Let me tell you about the recent changes.",
  },
];

interface UseChatModeVoiceOptions {
  mode: ChatMode;
  onModeChange: (mode: ChatMode) => void;
  onOpenRewind?: () => void;
  onSpeakChanges?: () => void;
  grokSpeaksEnabled?: boolean;
}

export function useChatModeVoice({
  mode,
  onModeChange,
  onOpenRewind,
  onSpeakChanges,
  grokSpeaksEnabled = true,
}: UseChatModeVoiceOptions) {
  const { speak, isSpeaking, stop } = useSpeechSynthesis();

  const speakIfEnabled = useCallback(
    (text: string) => {
      if (grokSpeaksEnabled) {
        speak(text, { rate: 1.1 });
      }
    },
    [grokSpeaksEnabled, speak]
  );

  const processVoiceCommand = useCallback(
    (transcript: string): boolean => {
      const normalizedTranscript = transcript.toLowerCase().trim();

      for (const command of VOICE_MODE_COMMANDS) {
        for (const pattern of command.patterns) {
          if (pattern.test(normalizedTranscript)) {
            switch (command.action) {
              case "switch-chat":
                if (mode !== "chat") {
                  onModeChange("chat");
                  speakIfEnabled(command.response);
                }
                return true;

              case "switch-create":
                if (mode !== "create") {
                  onModeChange("create");
                  speakIfEnabled(command.response);
                }
                return true;

              case "toggle":
                const newMode = mode === "chat" ? "create" : "chat";
                onModeChange(newMode);
                speakIfEnabled(
                  newMode === "chat"
                    ? "Switching to brainstorm mode."
                    : "Switching to create mode."
                );
                return true;

              case "open-rewind":
                onOpenRewind?.();
                speakIfEnabled(command.response);
                return true;

              case "speak-changes":
                onSpeakChanges?.();
                return true;
            }
          }
        }
      }

      return false;
    },
    [mode, onModeChange, onOpenRewind, onSpeakChanges, speakIfEnabled]
  );

  const getVoiceModeCommands = useCallback(() => {
    return [
      "Switch to brainstorm mode",
      "Switch to create mode",
      "Toggle mode",
      "Undo that",
      "What did you change",
      "Speak changes",
    ];
  }, []);

  return {
    processVoiceCommand,
    getVoiceModeCommands,
    speakIfEnabled,
    isSpeaking,
    stopSpeaking: stop,
  };
}
