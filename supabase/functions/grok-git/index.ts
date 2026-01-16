import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface GitRequest {
  action: 'commit' | 'history' | 'diff' | 'revert' | 'branch' | 'merge' | 'status' | 'checkout';
  projectId: string;
  message?: string;
  versionId?: string;
  branchName?: string;
  targetBranch?: string;
  files?: string[];
}

interface Commit {
  id: string;
  hash: string;
  message: string;
  author: string;
  timestamp: string;
  branch: string;
  parentId?: string;
  changes: {
    added: string[];
    modified: string[];
    deleted: string[];
  };
}

interface FileDiff {
  path: string;
  type: 'added' | 'modified' | 'deleted';
  additions: number;
  deletions: number;
  hunks: DiffHunk[];
}

interface DiffHunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  content: string;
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

    const request: GitRequest = await req.json();
    const { action, projectId, message, versionId, branchName, targetBranch, files } = request;

    // Verify project ownership
    const { data: project } = await supabase
      .from("projects")
      .select("id, user_id")
      .eq("id", projectId)
      .single();

    if (!project || project.user_id !== user.id) {
      throw new Error("Project not found or access denied");
    }

    let result: any;

    switch (action) {
      case 'commit':
        result = await createCommit(supabase, projectId, user.id, message || 'Update', files);
        break;
      case 'history':
        result = await getHistory(supabase, projectId, branchName);
        break;
      case 'diff':
        result = await getDiff(supabase, projectId, versionId);
        break;
      case 'revert':
        if (!versionId) throw new Error("versionId required for revert");
        result = await revertToVersion(supabase, projectId, versionId, user.id);
        break;
      case 'branch':
        if (!branchName) throw new Error("branchName required for branch");
        result = await createBranch(supabase, projectId, branchName);
        break;
      case 'merge':
        if (!branchName || !targetBranch) throw new Error("branchName and targetBranch required for merge");
        result = await mergeBranches(supabase, projectId, branchName, targetBranch, user.id);
        break;
      case 'status':
        result = await getStatus(supabase, projectId);
        break;
      case 'checkout':
        if (!versionId && !branchName) throw new Error("versionId or branchName required for checkout");
        result = await checkout(supabase, projectId, versionId, branchName);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Git service error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    );
  }
});

async function createCommit(
  supabase: any,
  projectId: string,
  userId: string,
  message: string,
  files?: string[]
): Promise<Commit> {
  // Get current files
  const { data: currentFiles } = await supabase
    .from("project_files")
    .select("file_path, content")
    .eq("project_id", projectId);

  // Get last version for parent reference
  const { data: lastVersion } = await supabase
    .from("project_versions")
    .select("id, changes")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1);

  const parentId = lastVersion?.[0]?.id;
  const parentFiles = lastVersion?.[0]?.changes?.files || {};

  // Calculate changes
  const added: string[] = [];
  const modified: string[] = [];
  const deleted: string[] = [];

  const currentFileMap: Record<string, string> = {};
  for (const file of currentFiles || []) {
    currentFileMap[file.file_path] = file.content || '';
    
    if (!parentFiles[file.file_path]) {
      added.push(file.file_path);
    } else if (parentFiles[file.file_path] !== file.content) {
      modified.push(file.file_path);
    }
  }

  for (const path of Object.keys(parentFiles)) {
    if (!currentFileMap[path]) {
      deleted.push(path);
    }
  }

  // Generate commit hash (simple hash without crypto import)
  const hashInput = `${projectId}${message}${Date.now()}`;
  const hash = btoa(hashInput).replace(/[^a-zA-Z0-9]/g, '').substring(0, 7).toLowerCase();

  // Create version entry
  const { data: version, error } = await supabase
    .from("project_versions")
    .insert({
      project_id: projectId,
      description: message,
      commit_message: message,
      commit_hash: hash,
      parent_version_id: parentId,
      branch: 'main',
      changes: {
        files: currentFileMap,
        added,
        modified,
        deleted,
      },
    })
    .select()
    .single();

  if (error) throw error;

  // Get user info for author
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("user_id", userId)
    .single();

  return {
    id: version.id,
    hash: hash,
    message: message,
    author: profile?.display_name || userId,
    timestamp: version.created_at,
    branch: version.branch || 'main',
    parentId: parentId,
    changes: { added, modified, deleted },
  };
}

async function getHistory(supabase: any, projectId: string, branch?: string): Promise<Commit[]> {
  let query = supabase
    .from("project_versions")
    .select("id, description, commit_message, commit_hash, parent_version_id, branch, created_at, changes")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (branch) {
    query = query.eq("branch", branch);
  }

  const { data, error } = await query;
  if (error) throw error;

  return (data || []).map((v: any) => ({
    id: v.id,
    hash: v.commit_hash || v.id.substring(0, 7),
    message: v.commit_message || v.description || 'No message',
    author: 'User',
    timestamp: v.created_at,
    branch: v.branch || 'main',
    parentId: v.parent_version_id,
    changes: {
      added: v.changes?.added || [],
      modified: v.changes?.modified || [],
      deleted: v.changes?.deleted || [],
    },
  }));
}

async function getDiff(supabase: any, projectId: string, versionId?: string): Promise<{ diffs: FileDiff[]; summary: any }> {
  // Get version to compare
  let currentVersion: any;
  let previousVersion: any;

  if (versionId) {
    const { data } = await supabase
      .from("project_versions")
      .select("*")
      .eq("id", versionId)
      .single();
    currentVersion = data;

    if (currentVersion?.parent_version_id) {
      const { data: parent } = await supabase
        .from("project_versions")
        .select("*")
        .eq("id", currentVersion.parent_version_id)
        .single();
      previousVersion = parent;
    }
  } else {
    // Get latest two versions
    const { data } = await supabase
      .from("project_versions")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(2);

    currentVersion = data?.[0];
    previousVersion = data?.[1];
  }

  const currentFiles = currentVersion?.changes?.files || {};
  const previousFiles = previousVersion?.changes?.files || {};

  const diffs: FileDiff[] = [];

  // Find added files
  for (const path of Object.keys(currentFiles)) {
    if (!previousFiles[path]) {
      const content = currentFiles[path];
      const lines = content.split('\n').length;
      diffs.push({
        path,
        type: 'added',
        additions: lines,
        deletions: 0,
        hunks: [{
          oldStart: 0,
          oldLines: 0,
          newStart: 1,
          newLines: lines,
          content: content.split('\n').map((l: string) => `+ ${l}`).join('\n'),
        }],
      });
    }
  }

  // Find modified files
  for (const path of Object.keys(currentFiles)) {
    if (previousFiles[path] && previousFiles[path] !== currentFiles[path]) {
      const diff = computeLineDiff(previousFiles[path], currentFiles[path]);
      diffs.push({
        path,
        type: 'modified',
        additions: diff.additions,
        deletions: diff.deletions,
        hunks: diff.hunks,
      });
    }
  }

  // Find deleted files
  for (const path of Object.keys(previousFiles)) {
    if (!currentFiles[path]) {
      const content = previousFiles[path];
      const lines = content.split('\n').length;
      diffs.push({
        path,
        type: 'deleted',
        additions: 0,
        deletions: lines,
        hunks: [{
          oldStart: 1,
          oldLines: lines,
          newStart: 0,
          newLines: 0,
          content: content.split('\n').map((l: string) => `- ${l}`).join('\n'),
        }],
      });
    }
  }

  return {
    diffs,
    summary: {
      filesChanged: diffs.length,
      additions: diffs.reduce((sum, d) => sum + d.additions, 0),
      deletions: diffs.reduce((sum, d) => sum + d.deletions, 0),
    },
  };
}

async function revertToVersion(
  supabase: any,
  projectId: string,
  versionId: string,
  userId: string
): Promise<{ success: boolean; message: string; restoredFiles: number }> {
  // Get the version to restore
  const { data: version, error: versionError } = await supabase
    .from("project_versions")
    .select("*")
    .eq("id", versionId)
    .single();

  if (versionError || !version) {
    throw new Error("Version not found");
  }

  const filesToRestore = version.changes?.files || {};

  // Delete current files
  await supabase
    .from("project_files")
    .delete()
    .eq("project_id", projectId);

  // Restore files from version
  const fileInserts = Object.entries(filesToRestore).map(([path, content]) => ({
    project_id: projectId,
    file_path: path,
    file_name: path.split('/').pop() || path,
    file_type: getFileType(path),
    content: content as string,
  }));

  if (fileInserts.length > 0) {
    await supabase.from("project_files").insert(fileInserts);
  }

  // Create a revert commit
  await createCommit(
    supabase, 
    projectId, 
    userId, 
    `Revert to: ${version.commit_message || version.description || versionId.substring(0, 7)}`
  );

  return {
    success: true,
    message: `Reverted to version ${version.commit_hash || versionId.substring(0, 7)}`,
    restoredFiles: fileInserts.length,
  };
}

async function createBranch(
  supabase: any,
  projectId: string,
  branchName: string
): Promise<{ success: boolean; branch: string }> {
  // Get latest version
  const { data: latest } = await supabase
    .from("project_versions")
    .select("*")
    .eq("project_id", projectId)
    .eq("branch", "main")
    .order("created_at", { ascending: false })
    .limit(1);

  if (!latest || latest.length === 0) {
    throw new Error("No commits found to branch from");
  }

  // Create branch point version
  const { error } = await supabase
    .from("project_versions")
    .insert({
      project_id: projectId,
      description: `Branch ${branchName} created`,
      commit_message: `Create branch: ${branchName}`,
      branch: branchName,
      parent_version_id: latest[0].id,
      changes: latest[0].changes,
    });

  if (error) throw error;

  return { success: true, branch: branchName };
}

async function mergeBranches(
  supabase: any,
  projectId: string,
  sourceBranch: string,
  targetBranch: string,
  userId: string
): Promise<{ success: boolean; message: string; conflicts: string[] }> {
  // Get latest versions from both branches
  const { data: sourceVersion } = await supabase
    .from("project_versions")
    .select("*")
    .eq("project_id", projectId)
    .eq("branch", sourceBranch)
    .order("created_at", { ascending: false })
    .limit(1);

  const { data: targetVersion } = await supabase
    .from("project_versions")
    .select("*")
    .eq("project_id", projectId)
    .eq("branch", targetBranch)
    .order("created_at", { ascending: false })
    .limit(1);

  if (!sourceVersion?.[0] || !targetVersion?.[0]) {
    throw new Error("Source or target branch not found");
  }

  const sourceFiles = sourceVersion[0].changes?.files || {};
  const targetFiles = targetVersion[0].changes?.files || {};

  // Simple merge: prefer source files, detect conflicts
  const mergedFiles: Record<string, string> = { ...targetFiles };
  const conflicts: string[] = [];

  for (const [path, content] of Object.entries(sourceFiles)) {
    if (targetFiles[path] && targetFiles[path] !== content) {
      // Conflict - mark it
      conflicts.push(path);
      // For now, prefer source (could implement conflict markers)
      mergedFiles[path] = content as string;
    } else {
      mergedFiles[path] = content as string;
    }
  }

  // Create merge commit
  await supabase
    .from("project_versions")
    .insert({
      project_id: projectId,
      description: `Merge ${sourceBranch} into ${targetBranch}`,
      commit_message: `Merge branch '${sourceBranch}' into ${targetBranch}`,
      branch: targetBranch,
      parent_version_id: targetVersion[0].id,
      changes: {
        files: mergedFiles,
        merged_from: sourceBranch,
      },
    });

  return {
    success: true,
    message: `Merged ${sourceBranch} into ${targetBranch}`,
    conflicts,
  };
}

async function getStatus(supabase: any, projectId: string): Promise<any> {
  // Get current files
  const { data: currentFiles } = await supabase
    .from("project_files")
    .select("file_path, content, updated_at")
    .eq("project_id", projectId);

  // Get last commit
  const { data: lastCommit } = await supabase
    .from("project_versions")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1);

  const committedFiles = lastCommit?.[0]?.changes?.files || {};

  // Calculate status
  const staged: string[] = [];
  const modified: string[] = [];
  const untracked: string[] = [];

  for (const file of currentFiles || []) {
    if (!committedFiles[file.file_path]) {
      untracked.push(file.file_path);
    } else if (committedFiles[file.file_path] !== file.content) {
      modified.push(file.file_path);
    }
  }

  // Get branches
  const { data: branches } = await supabase
    .from("project_versions")
    .select("branch")
    .eq("project_id", projectId);

  const uniqueBranches = [...new Set((branches || []).map((b: any) => b.branch).filter(Boolean))];

  return {
    branch: lastCommit?.[0]?.branch || 'main',
    lastCommit: lastCommit?.[0] ? {
      hash: lastCommit[0].commit_hash || lastCommit[0].id.substring(0, 7),
      message: lastCommit[0].commit_message || lastCommit[0].description,
      timestamp: lastCommit[0].created_at,
    } : null,
    staged,
    modified,
    untracked,
    branches: uniqueBranches,
    clean: staged.length === 0 && modified.length === 0 && untracked.length === 0,
  };
}

async function checkout(
  supabase: any,
  projectId: string,
  versionId?: string,
  branchName?: string
): Promise<{ success: boolean; message: string }> {
  let targetVersion: any;

  if (versionId) {
    const { data } = await supabase
      .from("project_versions")
      .select("*")
      .eq("id", versionId)
      .single();
    targetVersion = data;
  } else if (branchName) {
    const { data } = await supabase
      .from("project_versions")
      .select("*")
      .eq("project_id", projectId)
      .eq("branch", branchName)
      .order("created_at", { ascending: false })
      .limit(1);
    targetVersion = data?.[0];
  }

  if (!targetVersion) {
    throw new Error("Target version or branch not found");
  }

  // Delete current files
  await supabase
    .from("project_files")
    .delete()
    .eq("project_id", projectId);

  // Restore files from target version
  const filesToRestore = targetVersion.changes?.files || {};
  const fileInserts = Object.entries(filesToRestore).map(([path, content]) => ({
    project_id: projectId,
    file_path: path,
    file_name: path.split('/').pop() || path,
    file_type: getFileType(path),
    content: content as string,
  }));

  if (fileInserts.length > 0) {
    await supabase.from("project_files").insert(fileInserts);
  }

  return {
    success: true,
    message: `Checked out ${branchName || targetVersion.commit_hash || versionId?.substring(0, 7)}`,
  };
}

// Helper functions
function computeLineDiff(oldContent: string, newContent: string): { additions: number; deletions: number; hunks: DiffHunk[] } {
  const oldLines = oldContent.split('\n');
  const newLines = newContent.split('\n');
  
  let additions = 0;
  let deletions = 0;
  const diffLines: string[] = [];

  // Simple line-by-line diff
  const maxLines = Math.max(oldLines.length, newLines.length);
  for (let i = 0; i < maxLines; i++) {
    const oldLine = oldLines[i];
    const newLine = newLines[i];

    if (oldLine === undefined) {
      additions++;
      diffLines.push(`+ ${newLine}`);
    } else if (newLine === undefined) {
      deletions++;
      diffLines.push(`- ${oldLine}`);
    } else if (oldLine !== newLine) {
      deletions++;
      additions++;
      diffLines.push(`- ${oldLine}`);
      diffLines.push(`+ ${newLine}`);
    } else {
      diffLines.push(`  ${oldLine}`);
    }
  }

  return {
    additions,
    deletions,
    hunks: [{
      oldStart: 1,
      oldLines: oldLines.length,
      newStart: 1,
      newLines: newLines.length,
      content: diffLines.join('\n'),
    }],
  };
}

function getFileType(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() || '';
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
  };
  return typeMap[ext] || ext || 'text';
}
