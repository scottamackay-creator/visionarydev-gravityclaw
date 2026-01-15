import { useState } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { 
  Search, 
  FileCode, 
  FolderOpen, 
  ChevronRight, 
  ChevronDown,
  AlertTriangle,
  Star,
} from 'lucide-react';
import { SiteComponent, GroupedComponents } from '@/hooks/useSiteComponents';

interface NavigatorPanelProps {
  groupedComponents: GroupedComponents | Record<string, SiteComponent[]>;
  selectedComponent: SiteComponent | null;
  onSelectComponent: (component: SiteComponent) => void;
  loading?: boolean;
}

export function NavigatorPanel({
  groupedComponents,
  selectedComponent,
  onSelectComponent,
  loading,
}: NavigatorPanelProps) {
  const [search, setSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(Object.keys(groupedComponents)));

  const toggleGroup = (group: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(group)) {
        next.delete(group);
      } else {
        next.add(group);
      }
      return next;
    });
  };

  const filteredGroups = Object.entries(groupedComponents).reduce((acc, [group, components]) => {
    const filtered = components.filter(c => 
      c.component_name.toLowerCase().includes(search.toLowerCase()) ||
      c.component_path.toLowerCase().includes(search.toLowerCase())
    );
    if (filtered.length > 0) {
      acc[group] = filtered;
    }
    return acc;
  }, {} as Record<string, SiteComponent[]>);

  const totalComponents = Object.values(groupedComponents).flat().length;
  const filteredCount = Object.values(filteredGroups).flat().length;

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-muted-foreground text-xs animate-pulse">Loading components...</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Search */}
      <div className="p-2 shrink-0">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="h-7 pl-7 text-xs"
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground px-1">
          <span>{filteredCount} / {totalComponents} components</span>
          {search && (
            <Button variant="ghost" size="sm" onClick={() => setSearch('')} className="h-4 px-1 text-[10px]">
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Tree */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-1 space-y-0.5">
          {Object.entries(filteredGroups).map(([group, components]) => (
            <div key={group}>
              <Button
                variant="ghost"
                onClick={() => toggleGroup(group)}
                className="w-full h-7 justify-start px-2 gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                {expandedGroups.has(group) ? (
                  <ChevronDown className="h-3 w-3 shrink-0" />
                ) : (
                  <ChevronRight className="h-3 w-3 shrink-0" />
                )}
                <FolderOpen className="h-3 w-3 shrink-0" />
                <span className="truncate">{group}</span>
                <Badge variant="secondary" className="ml-auto text-[9px] h-4 px-1">
                  {components.length}
                </Badge>
              </Button>

              {expandedGroups.has(group) && (
                <div className="ml-4 space-y-0.5 mt-0.5">
                  {components.map((component) => (
                    <Button
                      key={component.id}
                      variant={selectedComponent?.id === component.id ? "secondary" : "ghost"}
                      onClick={() => onSelectComponent(component)}
                      className={cn(
                        "w-full h-auto py-1.5 px-2 justify-start gap-1.5 text-[11px]",
                        selectedComponent?.id === component.id && "bg-primary/10 border border-primary/20"
                      )}
                    >
                      <FileCode className="h-3 w-3 shrink-0 text-muted-foreground" />
                      <div className="flex-1 min-w-0 text-left">
                        <div className="truncate font-medium">{component.component_name}</div>
                        <div className="truncate text-[9px] text-muted-foreground">
                          {component.component_path.split('/').pop()}
                        </div>
                      </div>
                      {component.is_critical && (
                        <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0" />
                      )}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {Object.keys(filteredGroups).length === 0 && (
            <div className="py-8 text-center text-muted-foreground text-xs">
              No components found
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
