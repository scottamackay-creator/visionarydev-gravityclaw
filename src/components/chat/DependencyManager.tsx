import { useState, useCallback } from "react";
import { Package, Plus, X, ExternalLink, Search, Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";

interface Dependency {
  name: string;
  version: string;
  cdnUrl: string;
  description?: string;
}

interface DependencyManagerProps {
  dependencies: Dependency[];
  onAddDependency: (dep: Dependency) => void;
  onRemoveDependency: (name: string) => void;
  className?: string;
}

interface NpmPackageResult {
  name: string;
  version: string;
  description: string;
  links: {
    npm: string;
    homepage?: string;
  };
}

// Popular CDN providers
const CDN_PROVIDERS = {
  esm: (name: string, version: string) => `https://esm.sh/${name}@${version}`,
  unpkg: (name: string, version: string) => `https://unpkg.com/${name}@${version}`,
  jsdelivr: (name: string, version: string) => `https://cdn.jsdelivr.net/npm/${name}@${version}`,
};

// Popular packages for quick add
const POPULAR_PACKAGES: Dependency[] = [
  { name: "lodash", version: "4.17.21", cdnUrl: CDN_PROVIDERS.esm("lodash", "4.17.21"), description: "Utility library" },
  { name: "axios", version: "1.6.0", cdnUrl: CDN_PROVIDERS.esm("axios", "1.6.0"), description: "HTTP client" },
  { name: "dayjs", version: "1.11.10", cdnUrl: CDN_PROVIDERS.esm("dayjs", "1.11.10"), description: "Date library" },
  { name: "uuid", version: "9.0.0", cdnUrl: CDN_PROVIDERS.esm("uuid", "9.0.0"), description: "UUID generator" },
  { name: "gsap", version: "3.12.2", cdnUrl: CDN_PROVIDERS.esm("gsap", "3.12.2"), description: "Animation library" },
  { name: "chart.js", version: "4.4.0", cdnUrl: CDN_PROVIDERS.esm("chart.js", "4.4.0"), description: "Charts library" },
  { name: "three", version: "0.158.0", cdnUrl: CDN_PROVIDERS.esm("three", "0.158.0"), description: "3D graphics" },
  { name: "anime.js", version: "3.2.1", cdnUrl: CDN_PROVIDERS.esm("animejs", "3.2.1"), description: "Animation engine" },
];

export function DependencyManager({
  dependencies,
  onAddDependency,
  onRemoveDependency,
  className,
}: DependencyManagerProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<NpmPackageResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [addedPackages, setAddedPackages] = useState<Set<string>>(new Set(dependencies.map(d => d.name)));

  const searchNpm = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(
        `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(query)}&size=10`
      );
      const data = await response.json();
      setSearchResults(
        data.objects?.map((obj: { package: NpmPackageResult }) => obj.package) || []
      );
    } catch (error) {
      console.error("NPM search failed:", error);
      toast.error("Failed to search packages");
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    // Debounce search
    const timeout = setTimeout(() => searchNpm(value), 300);
    return () => clearTimeout(timeout);
  };

  const handleAddPackage = (pkg: NpmPackageResult | Dependency) => {
    const version = "version" in pkg ? pkg.version : "latest";
    const dep: Dependency = {
      name: pkg.name,
      version,
      cdnUrl: CDN_PROVIDERS.esm(pkg.name, version),
      description: pkg.description,
    };
    onAddDependency(dep);
    setAddedPackages(prev => new Set(prev).add(pkg.name));
    toast.success(`Added ${pkg.name}`);
  };

  const handleRemovePackage = (name: string) => {
    onRemoveDependency(name);
    setAddedPackages(prev => {
      const next = new Set(prev);
      next.delete(name);
      return next;
    });
  };

  return (
    <div className={cn("", className)}>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <Package className="h-4 w-4" />
            Dependencies
            {dependencies.length > 0 && (
              <Badge variant="secondary" className="ml-1">
                {dependencies.length}
              </Badge>
            )}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Package Manager
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search npm packages..."
                value={searchQuery}
                onChange={handleSearch}
                className="pl-9"
              />
              {isSearching && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
              )}
            </div>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="border rounded-lg">
                <ScrollArea className="h-[200px]">
                  <div className="p-2 space-y-1">
                    {searchResults.map((pkg) => (
                      <div
                        key={pkg.name}
                        className="flex items-center justify-between p-2 rounded-md hover:bg-accent/50 transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{pkg.name}</span>
                            <span className="text-xs text-muted-foreground">
                              v{pkg.version}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {pkg.description}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleAddPackage(pkg)}
                          disabled={addedPackages.has(pkg.name)}
                        >
                          {addedPackages.has(pkg.name) ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : (
                            <Plus className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}

            {/* Popular Packages */}
            {searchResults.length === 0 && !searchQuery && (
              <div>
                <h4 className="text-sm font-medium mb-2 text-muted-foreground">
                  Popular Packages
                </h4>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_PACKAGES.filter(p => !addedPackages.has(p.name)).map((pkg) => (
                    <Button
                      key={pkg.name}
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => handleAddPackage(pkg)}
                    >
                      <Plus className="h-3 w-3" />
                      {pkg.name}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Current Dependencies */}
            {dependencies.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2 text-muted-foreground">
                  Added Packages
                </h4>
                <div className="border rounded-lg divide-y">
                  {dependencies.map((dep) => (
                    <div
                      key={dep.name}
                      className="flex items-center justify-between p-2"
                    >
                      <div className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{dep.name}</span>
                        <span className="text-xs text-muted-foreground">
                          @{dep.version}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => window.open(`https://www.npmjs.com/package/${dep.name}`, "_blank")}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => handleRemovePackage(dep.name)}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CDN Info */}
            <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3">
              <p className="font-medium mb-1">How it works:</p>
              <p>
                Packages are loaded via ESM.sh CDN and can be imported directly in your code.
                Example: <code className="bg-background px-1 rounded">import _ from "lodash"</code>
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
