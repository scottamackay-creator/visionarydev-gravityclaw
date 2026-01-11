import { useWorkspace } from "./WorkspaceProvider";
import { ChatPanel } from "./panels/ChatPanel";
import { PreviewPanelView } from "./panels/PreviewPanelView";
import { CodePanel } from "./panels/CodePanel";
import { ComponentsPanel } from "./panels/ComponentsPanel";
import { ConsolePanel } from "./panels/ConsolePanel";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import type { SkillMode } from "@/components/chat/SkillModeSelector";

interface WorkbenchProps {
  // Chat props
  messages: Array<{ id?: string; role: 'user' | 'assistant'; content: string }>;
  isLoading: boolean;
  isStreaming: boolean;
  skillMode: SkillMode;
  sessions: any[];
  currentSession?: any;
  historyOpen: boolean;
  onHistoryOpenChange: (open: boolean) => void;
  onSend: (content: string) => void;
  onNewChat: () => void;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  
  // Preview props
  previewCode?: string;
  publishing?: boolean;
  isPublished?: boolean;
  publishedUrl?: string | null;
  onPublish?: () => void;
  onPreviewError?: (message: string, stack?: string) => void;
  
  // Optional features
  project?: any;
  greetingSent?: boolean;
  showRepromptBanner?: boolean;
  onRegeneratePreview?: () => void;
  apiKeyNeeded?: { needed: boolean; service?: string };
  healthAnalysis?: { shouldOfferRecovery?: boolean };
  isRecovering?: boolean;
  autoFixAvailable?: boolean;
  onAttemptRecovery?: () => void;
  
  // Tutorial
  isInTutorial?: boolean;
  tutorialProgress?: any;
  currentTutorialStep?: any;
  currentTrack?: any;
  onTutorialNextStep?: () => void;
  onTutorialPrevStep?: () => void;
  onTutorialExit?: () => void;
}

export function Workbench(props: WorkbenchProps) {
  const { getVisiblePanels, isPanelVisible, layout } = useWorkspace();
  
  const visiblePanels = getVisiblePanels();
  
  if (visiblePanels.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        <p>No panels visible. Use the panel toolbar to show panels.</p>
      </div>
    );
  }

  const renderPanel = (panelId: string) => {
    switch (panelId) {
      case 'preview':
        return (
          <PreviewPanelView
            code={props.previewCode}
            isStreaming={props.isStreaming}
            isPublished={props.isPublished}
            publishedUrl={props.publishedUrl}
            publishing={props.publishing}
            onFeedback={props.onSend}
            onPublish={props.onPublish}
            onGeneratePreview={() => props.onSend("Generate a complete visual HTML preview")}
            onError={props.onPreviewError}
          />
        );
      case 'chat':
        return (
          <ChatPanel
            messages={props.messages}
            isLoading={props.isLoading}
            isStreaming={props.isStreaming}
            skillMode={props.skillMode}
            sessions={props.sessions}
            currentSession={props.currentSession}
            historyOpen={props.historyOpen}
            onHistoryOpenChange={props.onHistoryOpenChange}
            onSend={props.onSend}
            onNewChat={props.onNewChat}
            onSelectSession={props.onSelectSession}
            onDeleteSession={props.onDeleteSession}
            project={props.project}
            greetingSent={props.greetingSent}
            showRepromptBanner={props.showRepromptBanner}
            onRegeneratePreview={props.onRegeneratePreview}
            apiKeyNeeded={props.apiKeyNeeded}
            healthAnalysis={props.healthAnalysis}
            isRecovering={props.isRecovering}
            autoFixAvailable={props.autoFixAvailable}
            onAttemptRecovery={props.onAttemptRecovery}
            isInTutorial={props.isInTutorial}
            tutorialProgress={props.tutorialProgress}
            currentTutorialStep={props.currentTutorialStep}
            currentTrack={props.currentTrack}
            onTutorialNextStep={props.onTutorialNextStep}
            onTutorialPrevStep={props.onTutorialPrevStep}
            onTutorialExit={props.onTutorialExit}
          />
        );
      case 'code':
        return <CodePanel code={props.previewCode} />;
      case 'components':
        return <ComponentsPanel onAddComponent={props.onSend} />;
      case 'console':
        return <ConsolePanel />;
      default:
        return null;
    }
  };

  return (
    <ResizablePanelGroup direction="horizontal" className="flex-1 min-h-0 min-w-0">
      {visiblePanels.map((panel, index) => (
        <div key={panel.id} className="contents">
          {index > 0 && <ResizableHandle withHandle />}
          <ResizablePanel
            defaultSize={panel.size}
            minSize={panel.minSize}
            className="min-w-0"
          >
            {renderPanel(panel.id)}
          </ResizablePanel>
        </div>
      ))}
    </ResizablePanelGroup>
  );
}
