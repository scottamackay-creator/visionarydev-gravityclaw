import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface DependencyRequest {
  action: 'list' | 'add' | 'remove' | 'update' | 'check' | 'search' | 'analyze';
  projectId: string;
  packages?: string[];
  isDev?: boolean;
  version?: string;
  query?: string;
}

interface PackageInfo {
  name: string;
  version: string;
  description?: string;
  homepage?: string;
  repository?: string;
  license?: string;
  isDev: boolean;
}

interface DependencyAnalysis {
  total: number;
  production: number;
  development: number;
  outdated: PackageInfo[];
  unused: string[];
  duplicates: string[];
  security: any[];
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

    const request: DependencyRequest = await req.json();
    const { action, projectId, packages, isDev = false, version, query } = request;

    // Verify project ownership
    const { data: project } = await supabase
      .from("projects")
      .select("id, user_id")
      .eq("id", projectId)
      .single();

    if (!project || project.user_id !== user.id) {
      throw new Error("Project not found or access denied");
    }

    // Get package.json
    const { data: packageFile } = await supabase
      .from("project_files")
      .select("id, content")
      .eq("project_id", projectId)
      .eq("file_name", "package.json")
      .single();

    let packageJson: any = {};
    if (packageFile?.content) {
      try {
        packageJson = JSON.parse(packageFile.content);
      } catch {
        packageJson = { dependencies: {}, devDependencies: {} };
      }
    }

    let result: any;

    switch (action) {
      case 'list':
        result = listDependencies(packageJson);
        break;
      case 'add':
        result = await addDependencies(supabase, projectId, packageFile?.id, packageJson, packages || [], isDev, version);
        break;
      case 'remove':
        result = await removeDependencies(supabase, projectId, packageFile?.id, packageJson, packages || []);
        break;
      case 'update':
        result = await updateDependencies(supabase, projectId, packageFile?.id, packageJson, packages || [], version);
        break;
      case 'check':
        result = await checkDependencies(packageJson);
        break;
      case 'search':
        result = await searchPackages(query || '');
        break;
      case 'analyze':
        result = await analyzeDependencies(supabase, projectId, packageJson);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Dependency manager error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    );
  }
});

function listDependencies(packageJson: any): { dependencies: PackageInfo[]; devDependencies: PackageInfo[] } {
  const mapDeps = (deps: Record<string, string>, isDev: boolean): PackageInfo[] => {
    return Object.entries(deps || {}).map(([name, version]) => ({
      name,
      version: version as string,
      isDev,
    }));
  };

  return {
    dependencies: mapDeps(packageJson.dependencies, false),
    devDependencies: mapDeps(packageJson.devDependencies, true),
  };
}

async function addDependencies(
  supabase: any,
  projectId: string,
  packageFileId: string | undefined,
  packageJson: any,
  packages: string[],
  isDev: boolean,
  version?: string
): Promise<any> {
  const added: string[] = [];
  const failed: { name: string; error: string }[] = [];

  for (const pkg of packages) {
    try {
      // Parse package@version format
      const [name, specifiedVersion] = pkg.split('@');
      const pkgVersion = specifiedVersion || version || 'latest';

      // Fetch package info from npm
      const npmInfo = await fetchNpmPackage(name);
      if (!npmInfo) {
        failed.push({ name, error: 'Package not found on npm' });
        continue;
      }

      const resolvedVersion = pkgVersion === 'latest' ? `^${npmInfo.version}` : pkgVersion;

      // Add to appropriate dependencies
      if (isDev) {
        packageJson.devDependencies = packageJson.devDependencies || {};
        packageJson.devDependencies[name] = resolvedVersion;
      } else {
        packageJson.dependencies = packageJson.dependencies || {};
        packageJson.dependencies[name] = resolvedVersion;
      }

      added.push(`${name}@${resolvedVersion}`);
    } catch (err) {
      failed.push({ name: pkg, error: err instanceof Error ? err.message : 'Unknown error' });
    }
  }

  // Sort dependencies alphabetically
  if (packageJson.dependencies) {
    packageJson.dependencies = sortObject(packageJson.dependencies);
  }
  if (packageJson.devDependencies) {
    packageJson.devDependencies = sortObject(packageJson.devDependencies);
  }

  // Update package.json in database
  const newContent = JSON.stringify(packageJson, null, 2);
  
  if (packageFileId) {
    await supabase
      .from("project_files")
      .update({ content: newContent, updated_at: new Date().toISOString() })
      .eq("id", packageFileId);
  } else {
    await supabase
      .from("project_files")
      .insert({
        project_id: projectId,
        file_path: "/package.json",
        file_name: "package.json",
        file_type: "json",
        content: newContent,
      });
  }

  return { added, failed, packageJson };
}

async function removeDependencies(
  supabase: any,
  projectId: string,
  packageFileId: string | undefined,
  packageJson: any,
  packages: string[]
): Promise<any> {
  const removed: string[] = [];
  const notFound: string[] = [];

  for (const pkg of packages) {
    let found = false;

    if (packageJson.dependencies?.[pkg]) {
      delete packageJson.dependencies[pkg];
      found = true;
    }
    if (packageJson.devDependencies?.[pkg]) {
      delete packageJson.devDependencies[pkg];
      found = true;
    }

    if (found) {
      removed.push(pkg);
    } else {
      notFound.push(pkg);
    }
  }

  // Update package.json in database
  if (packageFileId && removed.length > 0) {
    const newContent = JSON.stringify(packageJson, null, 2);
    await supabase
      .from("project_files")
      .update({ content: newContent, updated_at: new Date().toISOString() })
      .eq("id", packageFileId);
  }

  return { removed, notFound, packageJson };
}

async function updateDependencies(
  supabase: any,
  projectId: string,
  packageFileId: string | undefined,
  packageJson: any,
  packages: string[],
  version?: string
): Promise<any> {
  const updated: { name: string; from: string; to: string }[] = [];
  const failed: { name: string; error: string }[] = [];

  // If no packages specified, update all
  const packagesToUpdate = packages.length > 0 
    ? packages 
    : [...Object.keys(packageJson.dependencies || {}), ...Object.keys(packageJson.devDependencies || {})];

  for (const pkg of packagesToUpdate) {
    try {
      const npmInfo = await fetchNpmPackage(pkg);
      if (!npmInfo) {
        failed.push({ name: pkg, error: 'Package not found' });
        continue;
      }

      const newVersion = version || `^${npmInfo.version}`;
      let oldVersion: string | undefined;

      if (packageJson.dependencies?.[pkg]) {
        oldVersion = packageJson.dependencies[pkg];
        packageJson.dependencies[pkg] = newVersion;
      } else if (packageJson.devDependencies?.[pkg]) {
        oldVersion = packageJson.devDependencies[pkg];
        packageJson.devDependencies[pkg] = newVersion;
      }

      if (oldVersion && oldVersion !== newVersion) {
        updated.push({ name: pkg, from: oldVersion, to: newVersion });
      }
    } catch (err) {
      failed.push({ name: pkg, error: err instanceof Error ? err.message : 'Unknown error' });
    }
  }

  // Update package.json in database
  if (packageFileId && updated.length > 0) {
    const newContent = JSON.stringify(packageJson, null, 2);
    await supabase
      .from("project_files")
      .update({ content: newContent, updated_at: new Date().toISOString() })
      .eq("id", packageFileId);
  }

  return { updated, failed, packageJson };
}

async function checkDependencies(packageJson: any): Promise<any> {
  const outdated: { name: string; current: string; latest: string; type: string }[] = [];
  
  const checkDeps = async (deps: Record<string, string>, type: string) => {
    for (const [name, version] of Object.entries(deps || {})) {
      try {
        const npmInfo = await fetchNpmPackage(name);
        if (npmInfo) {
          const currentVersion = (version as string).replace(/[\^~]/, '');
          if (currentVersion !== npmInfo.version) {
            outdated.push({
              name,
              current: currentVersion,
              latest: npmInfo.version,
              type,
            });
          }
        }
      } catch {
        // Skip packages that can't be checked
      }
    }
  };

  await Promise.all([
    checkDeps(packageJson.dependencies, 'production'),
    checkDeps(packageJson.devDependencies, 'development'),
  ]);

  return {
    outdated,
    upToDate: outdated.length === 0,
    total: Object.keys(packageJson.dependencies || {}).length + Object.keys(packageJson.devDependencies || {}).length,
  };
}

async function searchPackages(query: string): Promise<any> {
  try {
    const response = await fetch(
      `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(query)}&size=20`
    );
    
    if (!response.ok) {
      throw new Error('Failed to search npm registry');
    }

    const data = await response.json();
    
    return {
      results: data.objects.map((obj: any) => ({
        name: obj.package.name,
        version: obj.package.version,
        description: obj.package.description,
        author: obj.package.author?.name,
        keywords: obj.package.keywords?.slice(0, 5),
        score: obj.score.final,
      })),
      total: data.total,
    };
  } catch (error) {
    return { results: [], error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

async function analyzeDependencies(
  supabase: any,
  projectId: string,
  packageJson: any
): Promise<DependencyAnalysis> {
  // Get all project files to check for unused dependencies
  const { data: files } = await supabase
    .from("project_files")
    .select("content")
    .eq("project_id", projectId);

  const allContent = (files || []).map((f: any) => f.content || '').join('\n');
  
  const allDeps = [
    ...Object.keys(packageJson.dependencies || {}),
    ...Object.keys(packageJson.devDependencies || {}),
  ];

  const unused: string[] = [];
  const usedImports = new Set<string>();

  // Check which dependencies are actually imported
  const importRegex = /(?:import|require)\s*\(?['"]([^'"./][^'"]*)['"]/g;
  let match;
  while ((match = importRegex.exec(allContent)) !== null) {
    // Get the package name (first part before /)
    const pkgName = match[1].split('/')[0];
    usedImports.add(pkgName);
  }

  // Find unused dependencies (excluding common build tools)
  const buildTools = ['typescript', 'vite', 'tailwindcss', 'postcss', 'autoprefixer', 'eslint', '@types/'];
  for (const dep of allDeps) {
    if (!usedImports.has(dep) && !buildTools.some(t => dep.startsWith(t))) {
      unused.push(dep);
    }
  }

  // Check for outdated
  const { outdated } = await checkDependencies(packageJson);

  return {
    total: allDeps.length,
    production: Object.keys(packageJson.dependencies || {}).length,
    development: Object.keys(packageJson.devDependencies || {}).length,
    outdated: outdated.map((o: any) => ({ ...o, isDev: packageJson.devDependencies?.[o.name] !== undefined })),
    unused,
    duplicates: [], // Would need lock file analysis
    security: [], // Would need security audit API
  };
}

async function fetchNpmPackage(name: string): Promise<any> {
  try {
    const response = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}/latest`);
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

function sortObject(obj: Record<string, any>): Record<string, any> {
  return Object.keys(obj)
    .sort()
    .reduce((sorted, key) => {
      sorted[key] = obj[key];
      return sorted;
    }, {} as Record<string, any>);
}
