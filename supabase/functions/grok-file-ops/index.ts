import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface FileOperation {
  action: 'read' | 'write' | 'delete' | 'move' | 'search' | 'list' | 'tree' | 'batch';
  projectId: string;
  path?: string;
  content?: string;
  newPath?: string;
  searchQuery?: string;
  searchOptions?: {
    caseSensitive?: boolean;
    regex?: boolean;
    fileTypes?: string[];
    maxResults?: number;
  };
  createBackup?: boolean;
  operations?: FileOperation[];
}

interface FileContent {
  path: string;
  name: string;
  content: string;
  type: string;
  size: number;
  lastModified: string;
}

interface FileTreeNode {
  name: string;
  path: string;
  type: 'file' | 'folder';
  children?: FileTreeNode[];
  size?: number;
  fileType?: string;
}

interface SearchResult {
  path: string;
  name: string;
  matches: {
    line: number;
    content: string;
    column: number;
  }[];
  score: number;
}

interface OperationResult {
  success: boolean;
  data?: any;
  error?: string;
  backup?: {
    versionId: string;
    timestamp: string;
  };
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

    // Verify user
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    const operation: FileOperation = await req.json();
    const { action, projectId, path, content, newPath, searchQuery, searchOptions, createBackup, operations } = operation;

    // Verify project ownership
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id, user_id")
      .eq("id", projectId)
      .single();

    if (projectError || !project || project.user_id !== user.id) {
      throw new Error("Project not found or access denied");
    }

    let result: OperationResult;

    switch (action) {
      case 'read':
        result = await readFile(supabase, projectId, path!);
        break;
      case 'write':
        result = await writeFile(supabase, projectId, path!, content!, createBackup);
        break;
      case 'delete':
        result = await deleteFile(supabase, projectId, path!, createBackup);
        break;
      case 'move':
        result = await moveFile(supabase, projectId, path!, newPath!, createBackup);
        break;
      case 'search':
        result = await searchFiles(supabase, projectId, searchQuery!, searchOptions);
        break;
      case 'list':
        result = await listDirectory(supabase, projectId, path || '/');
        break;
      case 'tree':
        result = await getFileTree(supabase, projectId);
        break;
      case 'batch':
        result = await batchOperations(supabase, projectId, operations!, createBackup);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    // Log the tool call
    await supabase.from("grok_tool_calls").insert({
      user_id: user.id,
      project_id: projectId,
      tool_name: `file_${action}`,
      tool_input: { path, searchQuery, newPath },
      tool_output: { success: result.success },
      status: result.success ? 'completed' : 'failed',
      error_message: result.error,
    });

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("File operation error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    );
  }
});

async function readFile(supabase: any, projectId: string, path: string): Promise<OperationResult> {
  const { data, error } = await supabase
    .from("project_files")
    .select("*")
    .eq("project_id", projectId)
    .eq("file_path", path)
    .single();

  if (error) {
    return { success: false, error: `File not found: ${path}` };
  }

  return {
    success: true,
    data: {
      path: data.file_path,
      name: data.file_name,
      content: data.content,
      type: data.file_type,
      size: data.content?.length || 0,
      lastModified: data.updated_at,
    } as FileContent,
  };
}

async function writeFile(
  supabase: any,
  projectId: string,
  path: string,
  content: string,
  createBackup?: boolean
): Promise<OperationResult> {
  let backupInfo;

  // Check if file exists
  const { data: existing } = await supabase
    .from("project_files")
    .select("id, content")
    .eq("project_id", projectId)
    .eq("file_path", path)
    .single();

  // Create backup if requested and file exists
  if (createBackup && existing) {
    const { data: version, error: versionError } = await supabase
      .from("project_versions")
      .insert({
        project_id: projectId,
        description: `Backup before modifying ${path}`,
        changes: { type: 'file_modify', path, previousContent: existing.content },
        commit_message: `Auto-backup: ${path}`,
      })
      .select("id, created_at")
      .single();

    if (!versionError && version) {
      backupInfo = { versionId: version.id, timestamp: version.created_at };
    }
  }

  const fileName = path.split('/').pop() || path;
  const fileType = getFileType(fileName);

  if (existing) {
    // Update existing file
    const { error } = await supabase
      .from("project_files")
      .update({ content, updated_at: new Date().toISOString() })
      .eq("id", existing.id);

    if (error) {
      return { success: false, error: `Failed to update file: ${error.message}` };
    }
  } else {
    // Create new file
    const { error } = await supabase
      .from("project_files")
      .insert({
        project_id: projectId,
        file_path: path,
        file_name: fileName,
        file_type: fileType,
        content,
      });

    if (error) {
      return { success: false, error: `Failed to create file: ${error.message}` };
    }
  }

  return { success: true, data: { path, written: content.length }, backup: backupInfo };
}

async function deleteFile(
  supabase: any,
  projectId: string,
  path: string,
  createBackup?: boolean
): Promise<OperationResult> {
  // Get file before deletion for backup
  const { data: existing } = await supabase
    .from("project_files")
    .select("*")
    .eq("project_id", projectId)
    .eq("file_path", path)
    .single();

  if (!existing) {
    return { success: false, error: `File not found: ${path}` };
  }

  let backupInfo;
  if (createBackup) {
    const { data: version } = await supabase
      .from("project_versions")
      .insert({
        project_id: projectId,
        description: `Backup before deleting ${path}`,
        changes: { type: 'file_delete', path, content: existing.content },
        commit_message: `Auto-backup: deleted ${path}`,
      })
      .select("id, created_at")
      .single();

    if (version) {
      backupInfo = { versionId: version.id, timestamp: version.created_at };
    }
  }

  const { error } = await supabase
    .from("project_files")
    .delete()
    .eq("id", existing.id);

  if (error) {
    return { success: false, error: `Failed to delete file: ${error.message}` };
  }

  return { success: true, data: { path, deleted: true }, backup: backupInfo };
}

async function moveFile(
  supabase: any,
  projectId: string,
  fromPath: string,
  toPath: string,
  createBackup?: boolean
): Promise<OperationResult> {
  const { data: existing } = await supabase
    .from("project_files")
    .select("*")
    .eq("project_id", projectId)
    .eq("file_path", fromPath)
    .single();

  if (!existing) {
    return { success: false, error: `File not found: ${fromPath}` };
  }

  let backupInfo;
  if (createBackup) {
    const { data: version } = await supabase
      .from("project_versions")
      .insert({
        project_id: projectId,
        description: `Backup before moving ${fromPath} to ${toPath}`,
        changes: { type: 'file_move', fromPath, toPath },
        commit_message: `Auto-backup: moved ${fromPath}`,
      })
      .select("id, created_at")
      .single();

    if (version) {
      backupInfo = { versionId: version.id, timestamp: version.created_at };
    }
  }

  const newFileName = toPath.split('/').pop() || toPath;
  const { error } = await supabase
    .from("project_files")
    .update({
      file_path: toPath,
      file_name: newFileName,
      updated_at: new Date().toISOString(),
    })
    .eq("id", existing.id);

  if (error) {
    return { success: false, error: `Failed to move file: ${error.message}` };
  }

  return { success: true, data: { fromPath, toPath, moved: true }, backup: backupInfo };
}

async function searchFiles(
  supabase: any,
  projectId: string,
  query: string,
  options?: FileOperation['searchOptions']
): Promise<OperationResult> {
  const { caseSensitive = false, regex = false, fileTypes, maxResults = 50 } = options || {};

  let dbQuery = supabase
    .from("project_files")
    .select("file_path, file_name, file_type, content")
    .eq("project_id", projectId);

  if (fileTypes && fileTypes.length > 0) {
    dbQuery = dbQuery.in("file_type", fileTypes);
  }

  const { data: files, error } = await dbQuery;

  if (error) {
    return { success: false, error: `Search failed: ${error.message}` };
  }

  const results: SearchResult[] = [];
  const searchPattern = regex 
    ? new RegExp(query, caseSensitive ? 'g' : 'gi')
    : null;

  for (const file of files || []) {
    if (!file.content) continue;

    const lines = file.content.split('\n');
    const matches: SearchResult['matches'] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      let found = false;
      let column = 0;

      if (searchPattern) {
        const match = searchPattern.exec(line);
        if (match) {
          found = true;
          column = match.index;
          searchPattern.lastIndex = 0; // Reset for next search
        }
      } else {
        const searchLine = caseSensitive ? line : line.toLowerCase();
        const searchQuery = caseSensitive ? query : query.toLowerCase();
        const idx = searchLine.indexOf(searchQuery);
        if (idx !== -1) {
          found = true;
          column = idx;
        }
      }

      if (found) {
        matches.push({
          line: i + 1,
          content: line.substring(Math.max(0, column - 50), column + 100).trim(),
          column,
        });
      }
    }

    if (matches.length > 0) {
      results.push({
        path: file.file_path,
        name: file.file_name,
        matches: matches.slice(0, 10), // Max 10 matches per file
        score: matches.length,
      });
    }

    if (results.length >= maxResults) break;
  }

  // Sort by score (number of matches)
  results.sort((a, b) => b.score - a.score);

  return { success: true, data: { results, total: results.length } };
}

async function listDirectory(
  supabase: any,
  projectId: string,
  path: string
): Promise<OperationResult> {
  const { data: files, error } = await supabase
    .from("project_files")
    .select("file_path, file_name, file_type, content")
    .eq("project_id", projectId);

  if (error) {
    return { success: false, error: `Failed to list directory: ${error.message}` };
  }

  // Normalize path
  const normalizedPath = path.endsWith('/') ? path : path + '/';
  const isRoot = path === '/' || path === '';

  const items: { name: string; type: 'file' | 'folder'; path: string; size?: number }[] = [];
  const seenFolders = new Set<string>();

  for (const file of files || []) {
    const filePath = file.file_path.startsWith('/') ? file.file_path : '/' + file.file_path;
    
    if (isRoot || filePath.startsWith(normalizedPath)) {
      const relativePath = isRoot ? filePath : filePath.slice(normalizedPath.length);
      const parts = relativePath.split('/').filter(Boolean);

      if (parts.length === 1) {
        // Direct child file
        items.push({
          name: parts[0],
          type: 'file',
          path: filePath,
          size: file.content?.length || 0,
        });
      } else if (parts.length > 1 && !seenFolders.has(parts[0])) {
        // Folder
        seenFolders.add(parts[0]);
        items.push({
          name: parts[0],
          type: 'folder',
          path: (isRoot ? '/' : normalizedPath) + parts[0],
        });
      }
    }
  }

  return { success: true, data: { path, items } };
}

async function getFileTree(supabase: any, projectId: string): Promise<OperationResult> {
  const { data: files, error } = await supabase
    .from("project_files")
    .select("file_path, file_name, file_type, content")
    .eq("project_id", projectId)
    .order("file_path");

  if (error) {
    return { success: false, error: `Failed to get file tree: ${error.message}` };
  }

  const root: FileTreeNode = { name: '/', path: '/', type: 'folder', children: [] };

  for (const file of files || []) {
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
          fileType: isLast ? file.file_type : undefined,
        };
        current.children.push(child);
      }

      current = child;
    }
  }

  // Sort children alphabetically, folders first
  const sortTree = (node: FileTreeNode) => {
    if (node.children) {
      node.children.sort((a, b) => {
        if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      node.children.forEach(sortTree);
    }
  };
  sortTree(root);

  return { success: true, data: root };
}

async function batchOperations(
  supabase: any,
  projectId: string,
  operations: FileOperation[],
  createBackup?: boolean
): Promise<OperationResult> {
  const results: OperationResult[] = [];
  let backupInfo;

  // Create a single backup for all operations if requested
  if (createBackup) {
    const { data: version } = await supabase
      .from("project_versions")
      .insert({
        project_id: projectId,
        description: `Batch backup for ${operations.length} operations`,
        changes: { type: 'batch', operationCount: operations.length },
        commit_message: `Auto-backup: batch operations`,
      })
      .select("id, created_at")
      .single();

    if (version) {
      backupInfo = { versionId: version.id, timestamp: version.created_at };
    }
  }

  for (const op of operations) {
    let result: OperationResult;
    
    switch (op.action) {
      case 'read':
        result = await readFile(supabase, projectId, op.path!);
        break;
      case 'write':
        result = await writeFile(supabase, projectId, op.path!, op.content!, false);
        break;
      case 'delete':
        result = await deleteFile(supabase, projectId, op.path!, false);
        break;
      case 'move':
        result = await moveFile(supabase, projectId, op.path!, op.newPath!, false);
        break;
      default:
        result = { success: false, error: `Unsupported batch action: ${op.action}` };
    }

    results.push(result);
  }

  const allSuccess = results.every(r => r.success);
  const errors = results.filter(r => !r.success).map(r => r.error);

  return {
    success: allSuccess,
    data: { results, totalOperations: operations.length, successCount: results.filter(r => r.success).length },
    error: errors.length > 0 ? errors.join('; ') : undefined,
    backup: backupInfo,
  };
}

function getFileType(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  const typeMap: Record<string, string> = {
    'ts': 'typescript',
    'tsx': 'typescript',
    'js': 'javascript',
    'jsx': 'javascript',
    'json': 'json',
    'css': 'css',
    'scss': 'scss',
    'html': 'html',
    'md': 'markdown',
    'yaml': 'yaml',
    'yml': 'yaml',
    'sql': 'sql',
    'py': 'python',
    'rb': 'ruby',
    'go': 'go',
    'rs': 'rust',
    'sh': 'shell',
    'bash': 'shell',
  };
  return typeMap[ext] || ext || 'text';
}
