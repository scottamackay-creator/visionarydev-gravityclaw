import React, { Suspense, lazy } from "react";
import { Loader2 } from "lucide-react";

// Define props type to match original MonacoEditor
interface MonacoEditorProps {
  value: string;
  language: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  onSave?: () => void;
}

// Lazy load the Monaco Editor component (named export)
const MonacoEditorLazy = lazy(() => 
  import("./MonacoEditor").then(module => ({ 
    default: module.MonacoEditor
  }))
);

// Loading skeleton for Monaco Editor
function EditorSkeleton() {
  return (
    <div className="w-full h-full min-h-[200px] flex items-center justify-center bg-muted/30 rounded-lg border border-border">
      <div className="flex flex-col items-center gap-2 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="text-sm">Loading editor...</span>
      </div>
    </div>
  );
}

export function LazyMonacoEditor(props: MonacoEditorProps) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <MonacoEditorLazy {...props} />
    </Suspense>
  );
}

export default LazyMonacoEditor;
