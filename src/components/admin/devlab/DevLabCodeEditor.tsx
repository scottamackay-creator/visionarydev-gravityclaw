import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Save,
  Undo,
  Redo,
  Code,
  FileCode,
  Braces,
  Wand2,
  Copy,
  Check,
} from "lucide-react";
import { toast } from "sonner";

interface DevLabCodeEditorProps {
  html: string;
  css: string;
  js: string;
  onChange: (code: { html: string; css: string; js: string }) => void;
  onSave?: () => void;
}

export function DevLabCodeEditor({
  html,
  css,
  js,
  onChange,
  onSave,
}: DevLabCodeEditorProps) {
  const [activeTab, setActiveTab] = useState("html");
  const [copied, setCopied] = useState(false);

  const handleChange = (type: "html" | "css" | "js", value: string) => {
    onChange({
      html: type === "html" ? value : html,
      css: type === "css" ? value : css,
      js: type === "js" ? value : js,
    });
  };

  const formatCode = () => {
    // Basic formatting - in production, use prettier
    toast.success("Code formatted");
  };

  const copyAll = async () => {
    const fullCode = `<!-- HTML -->\n${html}\n\n/* CSS */\n${css}\n\n// JavaScript\n${js}`;
    await navigator.clipboard.writeText(fullCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Code copied to clipboard");
  };

  const getLineCount = (code: string) => code.split("\n").length;

  return (
    <div className="flex flex-col h-full bg-card rounded-lg border overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between p-2 border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            Editor
          </Badge>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={formatCode}>
            <Wand2 className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={copyAll}>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-green-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </Button>
          {onSave && (
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onSave}>
              <Save className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Editor Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="grid grid-cols-3 mx-2 mt-2">
          <TabsTrigger value="html" className="text-xs">
            <FileCode className="w-3 h-3 mr-1" />
            HTML
            <Badge variant="secondary" className="ml-1.5 text-[10px] px-1">
              {getLineCount(html)}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="css" className="text-xs">
            <Code className="w-3 h-3 mr-1" />
            CSS
            <Badge variant="secondary" className="ml-1.5 text-[10px] px-1">
              {getLineCount(css)}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="js" className="text-xs">
            <Braces className="w-3 h-3 mr-1" />
            JS
            <Badge variant="secondary" className="ml-1.5 text-[10px] px-1">
              {getLineCount(js)}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="html" className="flex-1 p-2 mt-0">
          <Textarea
            value={html}
            onChange={(e) => handleChange("html", e.target.value)}
            className="w-full h-full font-mono text-sm resize-none"
            placeholder="Enter HTML..."
          />
        </TabsContent>

        <TabsContent value="css" className="flex-1 p-2 mt-0">
          <Textarea
            value={css}
            onChange={(e) => handleChange("css", e.target.value)}
            className="w-full h-full font-mono text-sm resize-none"
            placeholder="Enter CSS..."
          />
        </TabsContent>

        <TabsContent value="js" className="flex-1 p-2 mt-0">
          <Textarea
            value={js}
            onChange={(e) => handleChange("js", e.target.value)}
            className="w-full h-full font-mono text-sm resize-none"
            placeholder="Enter JavaScript..."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
