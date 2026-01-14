import { useState, useCallback } from "react";

export interface Dependency {
  name: string;
  version: string;
  cdnUrl: string;
  description?: string;
}

interface UseDependenciesOptions {
  onUpdate?: (dependencies: Dependency[]) => void;
}

// Generate import map for ESM modules
function generateImportMap(dependencies: Dependency[]): string {
  if (dependencies.length === 0) return "";
  
  const imports = dependencies.reduce((acc, dep) => ({
    ...acc,
    [dep.name]: dep.cdnUrl,
  }), {});

  return `<script type="importmap">
${JSON.stringify({ imports }, null, 2)}
</script>`;
}

// Generate CDN script tags for non-ESM usage
function generateCdnScripts(dependencies: Dependency[]): string {
  return dependencies
    .map(dep => `<script src="${dep.cdnUrl}"></script>`)
    .join("\n");
}

export function useDependencies(options: UseDependenciesOptions = {}) {
  const [dependencies, setDependencies] = useState<Dependency[]>([]);

  const addDependency = useCallback((dep: Dependency) => {
    setDependencies(prev => {
      // Don't add duplicates
      if (prev.some(d => d.name === dep.name)) {
        return prev.map(d => d.name === dep.name ? dep : d);
      }
      const next = [...prev, dep];
      options.onUpdate?.(next);
      return next;
    });
  }, [options]);

  const removeDependency = useCallback((name: string) => {
    setDependencies(prev => {
      const next = prev.filter(d => d.name !== name);
      options.onUpdate?.(next);
      return next;
    });
  }, [options]);

  const updateDependency = useCallback((name: string, updates: Partial<Dependency>) => {
    setDependencies(prev => {
      const next = prev.map(d => 
        d.name === name ? { ...d, ...updates } : d
      );
      options.onUpdate?.(next);
      return next;
    });
  }, [options]);

  const clearDependencies = useCallback(() => {
    setDependencies([]);
    options.onUpdate?.([]);
  }, [options]);

  const hasDependency = useCallback((name: string) => {
    return dependencies.some(d => d.name === name);
  }, [dependencies]);

  const getDependency = useCallback((name: string) => {
    return dependencies.find(d => d.name === name);
  }, [dependencies]);

  const generatePackageJson = useCallback((projectName: string = "my-project") => {
    return JSON.stringify({
      name: projectName.toLowerCase().replace(/\s+/g, "-"),
      version: "1.0.0",
      type: "module",
      dependencies: dependencies.reduce((acc, dep) => ({
        ...acc,
        [dep.name]: `^${dep.version}`,
      }), {}),
    }, null, 2);
  }, [dependencies]);

  const injectIntoHtml = useCallback((html: string, useImportMap = true): string => {
    if (dependencies.length === 0) return html;

    const injection = useImportMap 
      ? generateImportMap(dependencies)
      : generateCdnScripts(dependencies);

    // Inject before </head> or at start of <head>
    if (html.includes("</head>")) {
      return html.replace("</head>", `${injection}\n</head>`);
    } else if (html.includes("<head>")) {
      return html.replace("<head>", `<head>\n${injection}`);
    } else if (html.includes("<html")) {
      // Insert after opening html tag
      return html.replace(/<html[^>]*>/, `$&\n<head>${injection}</head>`);
    }
    // Prepend if no head tag found
    return `${injection}\n${html}`;
  }, [dependencies]);

  return {
    dependencies,
    addDependency,
    removeDependency,
    updateDependency,
    clearDependencies,
    hasDependency,
    getDependency,
    generatePackageJson,
    generateImportMap: () => generateImportMap(dependencies),
    generateCdnScripts: () => generateCdnScripts(dependencies),
    injectIntoHtml,
  };
}
