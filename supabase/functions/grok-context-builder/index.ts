import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ContextRequest {
  projectId: string;
  action: 'build' | 'relevant' | 'analyze' | 'dependencies' | 'patterns';
  forFile?: string;
  forTask?: string;
  depth?: 'shallow' | 'deep' | 'full';
}

interface ImportExport {
  file: string;
  imports: { from: string; names: string[] }[];
  exports: string[];
}

interface ProjectContext {
  projectId: string;
  fileTree: FileNode[];
  totalFiles: number;
  languages: Record<string, number>;
  importGraph: Record<string, string[]>;
  exportGraph: Record<string, string[]>;
  dependencyMap: Record<string, string[]>;
  componentPatterns: string[];
  stylingApproach: string;
  stateManagement: string[];
  entryPoints: string[];
  routerConfig?: string;
  layoutFiles: string[];
  utilityFiles: string[];
  hookFiles: string[];
  contextFiles: string[];
  typeFiles: string[];
  configFiles: string[];
  analyzedAt: string;
}

interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'folder';
  children?: FileNode[];
  size?: number;
  language?: string;
}

interface RelevantContext {
  mainFile: string;
  directImports: string[];
  transitiveImports: string[];
  sharedTypes: string[];
  relatedComponents: string[];
  utilities: string[];
  contextProviders: string[];
  hooks: string[];
  totalRelevantFiles: number;
  fileContents: Record<string, string>;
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

    const request: ContextRequest = await req.json();
    const { projectId, action, forFile, forTask, depth = 'deep' } = request;

    // Verify project ownership
    const { data: project } = await supabase
      .from("projects")
      .select("id, user_id")
      .eq("id", projectId)
      .single();

    if (!project || project.user_id !== user.id) {
      throw new Error("Project not found or access denied");
    }

    // Get all project files
    const { data: files, error: filesError } = await supabase
      .from("project_files")
      .select("file_path, file_name, file_type, content")
      .eq("project_id", projectId);

    if (filesError) throw filesError;

    let result: any;

    switch (action) {
      case 'build':
        result = await buildFullContext(files || [], projectId, depth);
        // Cache the context
        await cacheContext(supabase, projectId, user.id, result);
        break;
      case 'relevant':
        if (!forFile && !forTask) {
          throw new Error("forFile or forTask required for relevant context");
        }
        result = await getRelevantContext(files || [], forFile, forTask);
        break;
      case 'analyze':
        result = { fileCount: (files || []).length, patterns: detectPatterns(files || []) };
        break;
      case 'dependencies':
        result = await analyzeDependencies(files || []);
        break;
      case 'patterns':
        result = detectPatterns(files || []);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Context builder error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    );
  }
});

async function buildFullContext(
  files: any[],
  projectId: string,
  depth: string
): Promise<ProjectContext> {
  const importExports = parseAllImportsExports(files);
  const importGraph = buildImportGraph(importExports);
  const exportGraph = buildExportGraph(importExports);
  const dependencyMap = buildDependencyMap(importExports);
  const patterns = detectPatterns(files);
  const languages = countLanguages(files);

  // Categorize files
  const entryPoints = files
    .filter(f => /^(index|main|app)\.(tsx?|jsx?)$/i.test(f.file_name))
    .map(f => f.file_path);

  const routerConfig = files.find(f => 
    f.content?.includes('createBrowserRouter') || 
    f.content?.includes('BrowserRouter') ||
    f.content?.includes('Routes')
  )?.file_path;

  const layoutFiles = files
    .filter(f => /layout/i.test(f.file_path) || f.content?.includes('Outlet'))
    .map(f => f.file_path);

  const utilityFiles = files
    .filter(f => /\/(utils?|lib|helpers?)\//i.test(f.file_path))
    .map(f => f.file_path);

  const hookFiles = files
    .filter(f => /\/hooks?\//i.test(f.file_path) || /^use[A-Z]/.test(f.file_name))
    .map(f => f.file_path);

  const contextFiles = files
    .filter(f => /context/i.test(f.file_path) || f.content?.includes('createContext'))
    .map(f => f.file_path);

  const typeFiles = files
    .filter(f => /\.(d\.ts|types?\.ts)$/i.test(f.file_name) || /\/types?\//i.test(f.file_path))
    .map(f => f.file_path);

  const configFiles = files
    .filter(f => /\.(config|rc)\.(js|ts|json)$/i.test(f.file_name) || /^(vite|tailwind|tsconfig)/i.test(f.file_name))
    .map(f => f.file_path);

  // Detect styling approach
  let stylingApproach = 'css';
  if (files.some(f => f.content?.includes('className=') && f.content?.includes('tailwind'))) {
    stylingApproach = 'tailwind';
  } else if (files.some(f => f.file_name.includes('.module.'))) {
    stylingApproach = 'css-modules';
  } else if (files.some(f => f.content?.includes('styled-components') || f.content?.includes('styled.'))) {
    stylingApproach = 'styled-components';
  }

  // Detect state management
  const stateManagement: string[] = [];
  if (files.some(f => f.content?.includes('useState'))) stateManagement.push('useState');
  if (files.some(f => f.content?.includes('zustand'))) stateManagement.push('zustand');
  if (files.some(f => f.content?.includes('redux') || f.content?.includes('createSlice'))) stateManagement.push('redux');
  if (files.some(f => f.content?.includes('useContext'))) stateManagement.push('context');
  if (files.some(f => f.content?.includes('@tanstack/react-query'))) stateManagement.push('react-query');

  return {
    projectId,
    fileTree: buildFileTree(files),
    totalFiles: files.length,
    languages,
    importGraph,
    exportGraph,
    dependencyMap,
    componentPatterns: patterns.data?.componentPatterns || [],
    stylingApproach,
    stateManagement,
    entryPoints,
    routerConfig,
    layoutFiles,
    utilityFiles,
    hookFiles,
    contextFiles,
    typeFiles,
    configFiles,
    analyzedAt: new Date().toISOString(),
  };
}

async function getRelevantContext(
  files: any[],
  forFile?: string,
  forTask?: string
): Promise<RelevantContext> {
  const importExports = parseAllImportsExports(files);
  
  // Find the target file
  const targetFile = forFile ? files.find(f => f.file_path === forFile || f.file_path.endsWith(forFile)) : null;
  
  // Parse imports from target file
  let directImports: string[] = [];
  let transitiveImports: string[] = [];
  
  if (targetFile && targetFile.content) {
    const parsed = parseImportsExports(targetFile.content, targetFile.file_path);
    directImports = parsed.imports.map(i => i.from);
    
    // Get transitive imports (imports of imports)
    const visited = new Set<string>(directImports);
    for (const imp of directImports) {
      const impFile = files.find(f => 
        f.file_path === imp || 
        f.file_path.endsWith(imp + '.ts') || 
        f.file_path.endsWith(imp + '.tsx') ||
        f.file_path.endsWith(imp + '/index.ts') ||
        f.file_path.endsWith(imp + '/index.tsx')
      );
      if (impFile && impFile.content) {
        const subParsed = parseImportsExports(impFile.content, impFile.file_path);
        for (const subImp of subParsed.imports) {
          if (!visited.has(subImp.from)) {
            visited.add(subImp.from);
            transitiveImports.push(subImp.from);
          }
        }
      }
    }
  }

  // Find related files based on task description
  const relatedComponents: string[] = [];
  const utilities: string[] = [];
  const contextProviders: string[] = [];
  const hooks: string[] = [];
  const sharedTypes: string[] = [];

  if (forTask) {
    const taskLower = forTask.toLowerCase();
    for (const file of files) {
      const pathLower = file.file_path.toLowerCase();
      const nameLower = file.file_name.toLowerCase();

      // Check if file might be relevant to the task
      const keywords = taskLower.split(/\s+/);
      const isRelevant = keywords.some(kw => 
        kw.length > 3 && (pathLower.includes(kw) || file.content?.toLowerCase().includes(kw))
      );

      if (isRelevant) {
        if (/\/components?\//i.test(file.file_path)) {
          relatedComponents.push(file.file_path);
        } else if (/\/hooks?\//i.test(file.file_path) || /^use[A-Z]/.test(file.file_name)) {
          hooks.push(file.file_path);
        } else if (/\/context/i.test(file.file_path)) {
          contextProviders.push(file.file_path);
        } else if (/\/(utils?|lib|helpers?)\//i.test(file.file_path)) {
          utilities.push(file.file_path);
        } else if (/types?/i.test(file.file_path)) {
          sharedTypes.push(file.file_path);
        }
      }
    }
  }

  // Get file contents for relevant files (limit to prevent huge responses)
  const allRelevantPaths = [
    forFile,
    ...directImports.slice(0, 5),
    ...relatedComponents.slice(0, 3),
    ...hooks.slice(0, 3),
    ...utilities.slice(0, 2),
    ...sharedTypes.slice(0, 2),
  ].filter(Boolean) as string[];

  const fileContents: Record<string, string> = {};
  for (const path of allRelevantPaths) {
    const file = files.find(f => 
      f.file_path === path || 
      f.file_path.endsWith(path) ||
      f.file_path.endsWith(path + '.ts') ||
      f.file_path.endsWith(path + '.tsx')
    );
    if (file && file.content) {
      fileContents[file.file_path] = file.content.length > 5000 
        ? file.content.substring(0, 5000) + '\n// ... (truncated)'
        : file.content;
    }
  }

  return {
    mainFile: forFile || '',
    directImports,
    transitiveImports,
    sharedTypes,
    relatedComponents,
    utilities,
    contextProviders,
    hooks,
    totalRelevantFiles: Object.keys(fileContents).length,
    fileContents,
  };
}

function parseImportsExports(content: string, filePath: string): ImportExport {
  const imports: { from: string; names: string[] }[] = [];
  const exports: string[] = [];

  // Parse imports
  const importRegex = /import\s+(?:(\{[^}]+\})|(\*\s+as\s+\w+)|(\w+))?\s*(?:,\s*(?:(\{[^}]+\})|(\*\s+as\s+\w+)|(\w+)))?\s*from\s+['"]([^'"]+)['"]/g;
  let match;
  
  while ((match = importRegex.exec(content)) !== null) {
    const from = match[7];
    const names: string[] = [];
    
    // Named imports
    if (match[1]) {
      const namedMatch = match[1].match(/\{([^}]+)\}/);
      if (namedMatch) {
        names.push(...namedMatch[1].split(',').map(n => n.trim().split(' as ')[0].trim()));
      }
    }
    if (match[4]) {
      const namedMatch = match[4].match(/\{([^}]+)\}/);
      if (namedMatch) {
        names.push(...namedMatch[1].split(',').map(n => n.trim().split(' as ')[0].trim()));
      }
    }
    
    // Default imports
    if (match[3]) names.push(match[3]);
    if (match[6]) names.push(match[6]);
    
    // Star imports
    if (match[2]) names.push('*');
    if (match[5]) names.push('*');
    
    imports.push({ from, names });
  }

  // Parse exports
  const exportDefaultRegex = /export\s+default\s+(?:function|class|const|let|var)?\s*(\w+)?/g;
  const exportNamedRegex = /export\s+(?:const|let|var|function|class|interface|type)\s+(\w+)/g;
  const exportBracesRegex = /export\s+\{([^}]+)\}/g;

  while ((match = exportDefaultRegex.exec(content)) !== null) {
    exports.push(match[1] || 'default');
  }
  while ((match = exportNamedRegex.exec(content)) !== null) {
    exports.push(match[1]);
  }
  while ((match = exportBracesRegex.exec(content)) !== null) {
    exports.push(...match[1].split(',').map(n => n.trim().split(' as ')[0].trim()));
  }

  return { file: filePath, imports, exports };
}

function parseAllImportsExports(files: any[]): ImportExport[] {
  return files
    .filter(f => f.content && /\.(tsx?|jsx?)$/.test(f.file_name))
    .map(f => parseImportsExports(f.content, f.file_path));
}

function buildImportGraph(importExports: ImportExport[]): Record<string, string[]> {
  const graph: Record<string, string[]> = {};
  for (const ie of importExports) {
    graph[ie.file] = ie.imports.map(i => i.from);
  }
  return graph;
}

function buildExportGraph(importExports: ImportExport[]): Record<string, string[]> {
  const graph: Record<string, string[]> = {};
  for (const ie of importExports) {
    graph[ie.file] = ie.exports;
  }
  return graph;
}

function buildDependencyMap(importExports: ImportExport[]): Record<string, string[]> {
  // Which files depend on which file
  const dependents: Record<string, string[]> = {};
  
  for (const ie of importExports) {
    for (const imp of ie.imports) {
      if (!dependents[imp.from]) dependents[imp.from] = [];
      dependents[imp.from].push(ie.file);
    }
  }
  
  return dependents;
}

function detectPatterns(files: any[]): { success: boolean; data: { componentPatterns: string[] } } {
  const patterns: string[] = [];

  // Detect component patterns
  const hasPages = files.some(f => /\/pages?\//i.test(f.file_path));
  const hasComponents = files.some(f => /\/components?\//i.test(f.file_path));
  const hasFeatures = files.some(f => /\/features?\//i.test(f.file_path));
  const hasAtomicDesign = files.some(f => /\/(atoms?|molecules?|organisms?|templates?)\//i.test(f.file_path));

  if (hasAtomicDesign) patterns.push('atomic-design');
  if (hasFeatures) patterns.push('feature-based');
  if (hasPages && hasComponents) patterns.push('pages-components');

  // Detect hook patterns
  const hasCustomHooks = files.some(f => /^use[A-Z]/.test(f.file_name) && /\.(tsx?|jsx?)$/.test(f.file_name));
  if (hasCustomHooks) patterns.push('custom-hooks');

  // Detect data patterns
  const hasQueries = files.some(f => f.content?.includes('useQuery') || f.content?.includes('@tanstack/react-query'));
  const hasSupabase = files.some(f => f.content?.includes('@supabase'));
  
  if (hasQueries) patterns.push('react-query');
  if (hasSupabase) patterns.push('supabase');

  return { success: true, data: { componentPatterns: patterns } };
}

function countLanguages(files: any[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const file of files) {
    const ext = file.file_name.split('.').pop()?.toLowerCase() || 'unknown';
    counts[ext] = (counts[ext] || 0) + 1;
  }
  return counts;
}

function buildFileTree(files: any[]): FileNode[] {
  const root: FileNode = { name: '/', path: '/', type: 'folder', children: [] };

  for (const file of files) {
    const parts = file.file_path.split('/').filter(Boolean);
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      const currentPath = '/' + parts.slice(0, i + 1).join('/');

      if (!current.children) current.children = [];

      let child = current.children.find(c => c.name === part);

      if (!child) {
        child = {
          name: part,
          path: currentPath,
          type: isLast ? 'file' : 'folder',
          children: isLast ? undefined : [],
          size: isLast ? (file.content?.length || 0) : undefined,
          language: isLast ? file.file_type : undefined,
        };
        current.children.push(child);
      }

      current = child;
    }
  }

  return root.children || [];
}

async function analyzeDependencies(files: any[]): Promise<any> {
  // Find package.json
  const packageJson = files.find(f => f.file_name === 'package.json');
  if (!packageJson || !packageJson.content) {
    return { success: false, error: 'No package.json found' };
  }

  try {
    const pkg = JSON.parse(packageJson.content);
    return {
      success: true,
      data: {
        dependencies: pkg.dependencies || {},
        devDependencies: pkg.devDependencies || {},
        scripts: pkg.scripts || {},
        name: pkg.name,
        version: pkg.version,
      },
    };
  } catch {
    return { success: false, error: 'Failed to parse package.json' };
  }
}

async function cacheContext(supabase: any, projectId: string, userId: string, context: ProjectContext) {
  // Update or insert project context
  await supabase
    .from("grok_project_context")
    .upsert({
      project_id: projectId,
      user_id: userId,
      file_structure: context.fileTree,
      component_map: { 
        entryPoints: context.entryPoints,
        layouts: context.layoutFiles,
        hooks: context.hookFiles,
        contexts: context.contextFiles,
      },
      dependency_graph: context.importGraph,
      established_patterns: context.componentPatterns,
      design_system_summary: context.stylingApproach,
      last_analyzed_at: context.analyzedAt,
      updated_at: new Date().toISOString(),
    }, { 
      onConflict: 'project_id',
      ignoreDuplicates: false 
    });
}
