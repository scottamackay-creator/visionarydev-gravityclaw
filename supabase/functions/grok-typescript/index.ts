import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface TypeScriptRequest {
  action: 'diagnostics' | 'hover' | 'definition' | 'references' | 'completions' | 'quickfix' | 'analyze';
  projectId: string;
  file?: string;
  position?: { line: number; character: number };
  content?: string;
}

interface Diagnostic {
  file: string;
  line: number;
  character: number;
  message: string;
  severity: 'error' | 'warning' | 'info' | 'hint';
  code?: number;
  source?: string;
}

interface TypeInfo {
  type: string;
  documentation?: string;
  signature?: string;
}

interface Location {
  file: string;
  line: number;
  character: number;
  text?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    const request: TypeScriptRequest = await req.json();
    const { action, projectId, file, position, content } = request;

    // Verify project ownership
    const { data: project } = await supabase
      .from("projects")
      .select("id, user_id")
      .eq("id", projectId)
      .single();

    if (!project || project.user_id !== user.id) {
      throw new Error("Project not found or access denied");
    }

    // Get all TypeScript/JavaScript files
    const { data: files } = await supabase
      .from("project_files")
      .select("file_path, file_name, content")
      .eq("project_id", projectId);

    const tsFiles = (files || []).filter(f => 
      /\.(tsx?|jsx?)$/.test(f.file_name) && f.content
    );

    let result: any;

    switch (action) {
      case 'diagnostics':
        result = getDiagnostics(tsFiles, file);
        break;
      case 'hover':
        if (!file || !position) throw new Error("file and position required for hover");
        result = getHoverInfo(tsFiles, file, position);
        break;
      case 'definition':
        if (!file || !position) throw new Error("file and position required for definition");
        result = findDefinition(tsFiles, file, position);
        break;
      case 'references':
        if (!file || !position) throw new Error("file and position required for references");
        result = findReferences(tsFiles, file, position);
        break;
      case 'completions':
        if (!file || !position) throw new Error("file and position required for completions");
        result = getCompletions(tsFiles, file, position, content);
        break;
      case 'quickfix':
        if (!file) throw new Error("file required for quickfix");
        result = getQuickFixes(tsFiles, file, position);
        break;
      case 'analyze':
        result = analyzeProject(tsFiles);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("TypeScript service error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    );
  }
});

function getDiagnostics(files: any[], targetFile?: string): { diagnostics: Diagnostic[]; summary: any } {
  const diagnostics: Diagnostic[] = [];
  const filesToCheck = targetFile 
    ? files.filter(f => f.file_path === targetFile || f.file_path.endsWith(targetFile))
    : files;

  for (const file of filesToCheck) {
    if (!file.content) continue;
    
    const lines = file.content.split('\n');
    
    // Check for common TypeScript issues
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Check for 'any' type usage
      if (/:\s*any\b/.test(line)) {
        diagnostics.push({
          file: file.file_path,
          line: i + 1,
          character: line.indexOf('any'),
          message: "Avoid using 'any' type. Consider using a more specific type.",
          severity: 'warning',
          code: 7006,
          source: 'typescript',
        });
      }

      // Check for unused imports (basic)
      const importMatch = line.match(/import\s+(?:\{([^}]+)\}|(\w+))\s+from/);
      if (importMatch) {
        const imports = (importMatch[1] || importMatch[2] || '').split(',').map((s: string) => s.trim().split(' as ')[0].trim());
        for (const imp of imports) {
          if (imp && !file.content.split('\n').slice(i + 1).join('\n').includes(imp)) {
            // Could be unused, but might be a type import
            if (!line.includes('type ') && !line.includes('import type')) {
              diagnostics.push({
                file: file.file_path,
                line: i + 1,
                character: 0,
                message: `'${imp}' is declared but its value is never read.`,
                severity: 'hint',
                code: 6133,
                source: 'typescript',
              });
            }
          }
        }
      }

      // Check for console.log statements
      if (/console\.(log|warn|error|debug)/.test(line)) {
        diagnostics.push({
          file: file.file_path,
          line: i + 1,
          character: line.indexOf('console'),
          message: "Remove console statement before production.",
          severity: 'info',
          source: 'eslint',
        });
      }

      // Check for missing key prop in arrays
      if (/\.map\s*\(\s*[^)]*=>\s*</.test(line) && !line.includes('key=')) {
        // Check next few lines for key prop
        const nextLines = lines.slice(i, i + 5).join('\n');
        if (!nextLines.includes('key=')) {
          diagnostics.push({
            file: file.file_path,
            line: i + 1,
            character: 0,
            message: "Missing 'key' prop for element in array iteration.",
            severity: 'error',
            code: 2322,
            source: 'react',
          });
        }
      }

      // Check for incorrect hook usage
      if (/\buse[A-Z]\w*\s*\(/.test(line)) {
        // Check if inside a condition
        const beforeLine = lines.slice(Math.max(0, i - 10), i).join('\n');
        if (/if\s*\(/.test(beforeLine) && !beforeLine.includes('{')) {
          diagnostics.push({
            file: file.file_path,
            line: i + 1,
            character: 0,
            message: "React Hook may be conditionally called. Hooks must be called in the same order in every component render.",
            severity: 'error',
            code: 2000,
            source: 'react-hooks',
          });
        }
      }
    }
  }

  return {
    diagnostics,
    summary: {
      total: diagnostics.length,
      errors: diagnostics.filter(d => d.severity === 'error').length,
      warnings: diagnostics.filter(d => d.severity === 'warning').length,
      hints: diagnostics.filter(d => d.severity === 'hint' || d.severity === 'info').length,
    },
  };
}

function getHoverInfo(files: any[], targetFile: string, position: { line: number; character: number }): TypeInfo | null {
  const file = files.find(f => f.file_path === targetFile || f.file_path.endsWith(targetFile));
  if (!file || !file.content) return null;

  const lines = file.content.split('\n');
  const line = lines[position.line - 1];
  if (!line) return null;

  // Get word at position
  const wordMatch = getWordAtPosition(line, position.character);
  if (!wordMatch) return null;

  const word = wordMatch.word;

  // Try to find type information
  // Check if it's an import
  if (line.includes('import')) {
    return {
      type: `(imported) ${word}`,
      documentation: `Imported from module`,
    };
  }

  // Check if it's a React hook
  if (word.startsWith('use') && word.length > 3) {
    return {
      type: `function ${word}(): ReturnType`,
      documentation: `React Hook - ${word}`,
      signature: `${word}(...args): ReturnType`,
    };
  }

  // Check if it's a component
  if (/^[A-Z]/.test(word)) {
    return {
      type: `(component) ${word}`,
      documentation: `React Component`,
      signature: `<${word} {...props} />`,
    };
  }

  // Check for function definition
  const funcMatch = file.content.match(new RegExp(`(?:function|const|let|var)\\s+${word}\\s*[=:]?\\s*(?:async\\s*)?(?:\\([^)]*\\)|\\([^)]*\\)\\s*=>)`));
  if (funcMatch) {
    return {
      type: `function ${word}`,
      documentation: 'Local function',
    };
  }

  // Check for variable/const definition
  const varMatch = file.content.match(new RegExp(`(?:const|let|var)\\s+${word}\\s*(?::\\s*([^=]+))?\\s*=`));
  if (varMatch) {
    return {
      type: varMatch[1]?.trim() || 'unknown',
      documentation: 'Local variable',
    };
  }

  return {
    type: word,
    documentation: 'No additional information available',
  };
}

function findDefinition(files: any[], targetFile: string, position: { line: number; character: number }): Location | null {
  const file = files.find(f => f.file_path === targetFile || f.file_path.endsWith(targetFile));
  if (!file || !file.content) return null;

  const lines = file.content.split('\n');
  const line = lines[position.line - 1];
  if (!line) return null;

  const wordMatch = getWordAtPosition(line, position.character);
  if (!wordMatch) return null;

  const word = wordMatch.word;

  // Check imports first
  const importRegex = new RegExp(`import\\s+(?:\\{[^}]*\\b${word}\\b[^}]*\\}|${word})\\s+from\\s+['"]([^'"]+)['"]`);
  const importMatch = file.content.match(importRegex);
  
  if (importMatch) {
    const importPath = importMatch[1];
    // Find the imported file
    const importedFile = files.find(f => 
      f.file_path.includes(importPath) || 
      f.file_path.endsWith(importPath + '.ts') ||
      f.file_path.endsWith(importPath + '.tsx') ||
      f.file_path.endsWith(importPath + '/index.ts') ||
      f.file_path.endsWith(importPath + '/index.tsx')
    );

    if (importedFile) {
      // Find the export in that file
      const exportRegex = new RegExp(`export\\s+(?:default\\s+)?(?:function|const|class|interface|type)?\\s*${word}`);
      const exportLines = importedFile.content.split('\n');
      for (let i = 0; i < exportLines.length; i++) {
        if (exportRegex.test(exportLines[i])) {
          return {
            file: importedFile.file_path,
            line: i + 1,
            character: exportLines[i].indexOf(word),
            text: exportLines[i].trim(),
          };
        }
      }
    }
  }

  // Search in same file
  const definitionRegex = new RegExp(`(?:function|const|let|var|class|interface|type)\\s+${word}\\b`);
  for (let i = 0; i < lines.length; i++) {
    if (definitionRegex.test(lines[i]) && i + 1 !== position.line) {
      return {
        file: file.file_path,
        line: i + 1,
        character: lines[i].indexOf(word),
        text: lines[i].trim(),
      };
    }
  }

  return null;
}

function findReferences(files: any[], targetFile: string, position: { line: number; character: number }): Location[] {
  const file = files.find(f => f.file_path === targetFile || f.file_path.endsWith(targetFile));
  if (!file || !file.content) return [];

  const lines = file.content.split('\n');
  const line = lines[position.line - 1];
  if (!line) return [];

  const wordMatch = getWordAtPosition(line, position.character);
  if (!wordMatch) return [];

  const word = wordMatch.word;
  const references: Location[] = [];

  // Search all files for the word
  for (const f of files) {
    if (!f.content) continue;
    
    const fileLines = f.content.split('\n');
    const wordRegex = new RegExp(`\\b${word}\\b`, 'g');
    
    for (let i = 0; i < fileLines.length; i++) {
      const l = fileLines[i];
      let match;
      while ((match = wordRegex.exec(l)) !== null) {
        references.push({
          file: f.file_path,
          line: i + 1,
          character: match.index,
          text: l.trim().substring(0, 100),
        });
      }
    }
  }

  return references;
}

function getCompletions(files: any[], targetFile: string, position: { line: number; character: number }, content?: string): any[] {
  const file = files.find(f => f.file_path === targetFile || f.file_path.endsWith(targetFile));
  const fileContent = content || file?.content;
  if (!fileContent) return [];

  const lines = fileContent.split('\n');
  const line = lines[position.line - 1];
  if (!line) return [];

  const beforeCursor = line.substring(0, position.character);
  const completions: any[] = [];

  // React hooks
  if (beforeCursor.endsWith('use')) {
    const hooks = ['useState', 'useEffect', 'useCallback', 'useMemo', 'useRef', 'useContext', 'useReducer', 'useLayoutEffect'];
    completions.push(...hooks.map(h => ({
      label: h,
      kind: 'function',
      detail: 'React Hook',
      insertText: h,
    })));
  }

  // Common imports
  if (line.includes('import')) {
    const commonImports = [
      { label: 'React', from: 'react' },
      { label: 'useState', from: 'react' },
      { label: 'useEffect', from: 'react' },
      { label: 'Button', from: '@/components/ui/button' },
      { label: 'Input', from: '@/components/ui/input' },
    ];
    completions.push(...commonImports.map(i => ({
      label: i.label,
      kind: 'module',
      detail: `from '${i.from}'`,
      insertText: i.label,
    })));
  }

  // CSS classes (if using Tailwind)
  if (beforeCursor.includes('className="') || beforeCursor.includes("className='")) {
    const tailwindClasses = [
      'flex', 'flex-col', 'items-center', 'justify-center', 'gap-2', 'gap-4',
      'p-2', 'p-4', 'px-4', 'py-2', 'm-2', 'm-4',
      'w-full', 'h-full', 'min-h-screen',
      'text-sm', 'text-lg', 'font-bold', 'font-medium',
      'bg-background', 'bg-primary', 'text-foreground', 'text-muted-foreground',
      'rounded', 'rounded-lg', 'shadow', 'border',
    ];
    completions.push(...tailwindClasses.map(c => ({
      label: c,
      kind: 'property',
      detail: 'Tailwind CSS',
      insertText: c,
    })));
  }

  return completions;
}

function getQuickFixes(files: any[], targetFile: string, position?: { line: number; character: number }): any[] {
  const { diagnostics } = getDiagnostics(files, targetFile);
  const fixes: any[] = [];

  for (const diag of diagnostics) {
    if (position && (diag.line !== position.line)) continue;

    switch (diag.code) {
      case 7006: // any type
        fixes.push({
          title: "Replace 'any' with 'unknown'",
          edit: { find: ': any', replace: ': unknown' },
          diagnostic: diag,
        });
        break;
      case 6133: // unused import
        fixes.push({
          title: 'Remove unused import',
          edit: { type: 'remove-line', line: diag.line },
          diagnostic: diag,
        });
        break;
    }
  }

  return fixes;
}

function analyzeProject(files: any[]): any {
  const { diagnostics, summary } = getDiagnostics(files);
  
  // Count file types
  const fileTypes: Record<string, number> = {};
  for (const file of files) {
    const ext = file.file_name.split('.').pop() || 'unknown';
    fileTypes[ext] = (fileTypes[ext] || 0) + 1;
  }

  // Count components, hooks, etc.
  let components = 0;
  let hooks = 0;
  let contexts = 0;
  let utilities = 0;

  for (const file of files) {
    if (!file.content) continue;
    if (/export\s+(?:default\s+)?function\s+[A-Z]/.test(file.content)) components++;
    if (/export\s+(?:function|const)\s+use[A-Z]/.test(file.content)) hooks++;
    if (/createContext/.test(file.content)) contexts++;
    if (/\/(utils?|lib|helpers?)\//.test(file.file_path)) utilities++;
  }

  return {
    files: {
      total: files.length,
      byType: fileTypes,
    },
    structure: {
      components,
      hooks,
      contexts,
      utilities,
    },
    diagnostics: summary,
    topIssues: diagnostics.slice(0, 10),
  };
}

function getWordAtPosition(line: string, character: number): { word: string; start: number; end: number } | null {
  const wordRegex = /[\w$]+/g;
  let match;
  
  while ((match = wordRegex.exec(line)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    
    if (character >= start && character <= end) {
      return { word: match[0], start, end };
    }
  }
  
  return null;
}
