import { useRef, useEffect, useCallback } from "react";
import Editor, { OnMount, OnChange } from "@monaco-editor/react";
import { useTheme } from "@/contexts/ThemeContext";
import { Loader2 } from "lucide-react";

interface MonacoEditorProps {
  value: string;
  language: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  onSave?: () => void;
}

export function MonacoEditor({ 
  value, 
  language, 
  onChange,
  readOnly = false,
  onSave
}: MonacoEditorProps) {
  const { theme } = useTheme();
  const editorRef = useRef<any>(null);

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;

    // Add keyboard shortcuts
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      onSave?.();
    });

    // Custom theme matching our design system
    monaco.editor.defineTheme('visionaryDark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6b7280', fontStyle: 'italic' },
        { token: 'keyword', foreground: '60a5fa', fontStyle: 'bold' },
        { token: 'string', foreground: '34d399' },
        { token: 'number', foreground: 'f472b6' },
        { token: 'type', foreground: '818cf8' },
        { token: 'function', foreground: 'fbbf24' },
        { token: 'variable', foreground: 'e2e8f0' },
        { token: 'tag', foreground: '60a5fa' },
        { token: 'attribute.name', foreground: 'c4b5fd' },
        { token: 'attribute.value', foreground: '34d399' },
      ],
      colors: {
        'editor.background': '#0d1117',
        'editor.foreground': '#e2e8f0',
        'editor.lineHighlightBackground': '#1e293b',
        'editor.selectionBackground': '#3b82f640',
        'editorCursor.foreground': '#60a5fa',
        'editorLineNumber.foreground': '#475569',
        'editorLineNumber.activeForeground': '#94a3b8',
        'editor.inactiveSelectionBackground': '#3b82f620',
        'editorIndentGuide.background': '#1e293b',
        'editorIndentGuide.activeBackground': '#334155',
      }
    });

    monaco.editor.defineTheme('visionaryLight', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6b7280', fontStyle: 'italic' },
        { token: 'keyword', foreground: '2563eb', fontStyle: 'bold' },
        { token: 'string', foreground: '059669' },
        { token: 'number', foreground: 'db2777' },
        { token: 'type', foreground: '7c3aed' },
        { token: 'function', foreground: 'd97706' },
        { token: 'variable', foreground: '1f2937' },
        { token: 'tag', foreground: '2563eb' },
        { token: 'attribute.name', foreground: '7c3aed' },
        { token: 'attribute.value', foreground: '059669' },
      ],
      colors: {
        'editor.background': '#fafaf9',
        'editor.foreground': '#1f2937',
        'editor.lineHighlightBackground': '#f3f4f6',
        'editor.selectionBackground': '#3b82f630',
        'editorCursor.foreground': '#2563eb',
        'editorLineNumber.foreground': '#9ca3af',
        'editorLineNumber.activeForeground': '#4b5563',
        'editor.inactiveSelectionBackground': '#3b82f615',
        'editorIndentGuide.background': '#e5e7eb',
        'editorIndentGuide.activeBackground': '#d1d5db',
      }
    });

    // Set the theme based on current mode
    monaco.editor.setTheme(theme === 'dark' ? 'visionaryDark' : 'visionaryLight');
  };

  // Update theme when it changes
  useEffect(() => {
    if (editorRef.current) {
      const monaco = (window as any).monaco;
      if (monaco) {
        monaco.editor.setTheme(theme === 'dark' ? 'visionaryDark' : 'visionaryLight');
      }
    }
  }, [theme]);

  const handleChange: OnChange = useCallback((value) => {
    onChange?.(value || "");
  }, [onChange]);

  // Map our file types to Monaco languages
  const getMonacoLanguage = (lang: string): string => {
    const langMap: Record<string, string> = {
      'html': 'html',
      'css': 'css',
      'javascript': 'javascript',
      'typescript': 'typescript',
      'typescriptreact': 'typescript',
      'javascriptreact': 'javascript',
      'json': 'json',
      'markdown': 'markdown',
      'xml': 'xml',
      'python': 'python',
      'yaml': 'yaml',
      'text': 'plaintext'
    };
    return langMap[lang] || 'plaintext';
  };

  return (
    <div className="h-full w-full">
      <Editor
        height="100%"
        language={getMonacoLanguage(language)}
        value={value}
        onChange={handleChange}
        onMount={handleMount}
        theme={theme === 'dark' ? 'visionaryDark' : 'visionaryLight'}
        options={{
          readOnly,
          minimap: { enabled: true, scale: 1 },
          fontSize: 13,
          fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
          fontLigatures: true,
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: 'on',
          bracketPairColorization: { enabled: true },
          guides: {
            bracketPairs: true,
            indentation: true
          },
          padding: { top: 12, bottom: 12 },
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          renderLineHighlight: 'all',
          formatOnPaste: true,
          formatOnType: true,
          suggestOnTriggerCharacters: true,
          quickSuggestions: true,
          scrollbar: {
            verticalScrollbarSize: 10,
            horizontalScrollbarSize: 10
          }
        }}
        loading={
          <div className="h-full flex items-center justify-center bg-background">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        }
      />
    </div>
  );
}
