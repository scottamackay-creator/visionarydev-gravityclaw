import React, { useState, forwardRef } from 'react';
import { ChevronRight, ChevronDown, File, Folder, AlertTriangle, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { SiteComponent, GroupedComponents } from '@/hooks/useSiteComponents';

interface SiteNavigatorProps {
  groupedComponents: GroupedComponents;
  selectedComponent: SiteComponent | null;
  onSelectComponent: (component: SiteComponent) => void;
  loading?: boolean;
}

interface TreeNodeProps {
  label: string;
  icon: React.ReactNode;
  children?: React.ReactNode;
  defaultOpen?: boolean;
  count?: number;
}

function TreeNode({ label, icon, children, defaultOpen = false, count }: TreeNodeProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 w-full px-2 py-1.5 hover:bg-muted/50 rounded-md text-sm transition-colors"
      >
        {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        {icon}
        <span className="flex-1 text-left">{label}</span>
        {count !== undefined && (
          <Badge variant="secondary" className="text-xs">
            {count}
          </Badge>
        )}
      </button>
      {isOpen && <div className="ml-4 border-l border-border pl-2">{children}</div>}
    </div>
  );
}

interface ComponentItemProps {
  component: SiteComponent;
  isSelected: boolean;
  onClick: () => void;
}

const ComponentItem = forwardRef<HTMLButtonElement, ComponentItemProps>(
  function ComponentItem({ component, isSelected, onClick }, ref) {
    const isRecent = new Date(component.last_modified).getTime() > Date.now() - 24 * 60 * 60 * 1000;

    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            ref={ref}
            onClick={onClick}
            className={cn(
              'flex items-center gap-2 w-full px-2 py-1.5 rounded-md text-sm transition-colors text-left',
              isSelected ? 'bg-primary/10 text-primary' : 'hover:bg-muted/50'
            )}
          >
            <File className="h-4 w-4 shrink-0" />
            <span className="truncate flex-1">{component.component_name}</span>
            {component.is_critical && (
              <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0" />
            )}
            {isRecent && (
              <Clock className="h-3 w-3 text-blue-500 shrink-0" />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" className="max-w-xs">
          <div className="space-y-1">
            <p className="font-medium">{component.component_path}</p>
            {component.description && (
              <p className="text-xs text-muted-foreground">{component.description}</p>
            )}
            {component.is_critical && (
              <p className="text-xs text-amber-500">⚠️ Critical component - requires extra review</p>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    );
  }
);

export function SiteNavigator({
  groupedComponents,
  selectedComponent,
  onSelectComponent,
  loading,
}: SiteNavigatorProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filterComponents = (components: SiteComponent[]) => {
    if (!searchQuery) return components;
    const query = searchQuery.toLowerCase();
    return components.filter(
      c =>
        c.component_name.toLowerCase().includes(query) ||
        c.component_path.toLowerCase().includes(query)
    );
  };

  const sections = [
    { key: 'pages', label: 'Pages', icon: <Folder className="h-4 w-4 text-blue-500" />, components: groupedComponents.pages },
    { key: 'components', label: 'Components', icon: <Folder className="h-4 w-4 text-green-500" />, components: groupedComponents.components },
    { key: 'contexts', label: 'Contexts', icon: <Folder className="h-4 w-4 text-purple-500" />, components: groupedComponents.contexts },
    { key: 'hooks', label: 'Hooks', icon: <Folder className="h-4 w-4 text-orange-500" />, components: groupedComponents.hooks },
    { key: 'styles', label: 'Styles', icon: <Folder className="h-4 w-4 text-pink-500" />, components: groupedComponents.styles },
    { key: 'utilities', label: 'Utilities', icon: <Folder className="h-4 w-4 text-gray-500" />, components: groupedComponents.utilities },
  ];

  if (loading) {
    return (
      <div className="p-4 space-y-2">
        <div className="h-8 bg-muted animate-pulse rounded" />
        <div className="h-6 bg-muted animate-pulse rounded w-3/4" />
        <div className="h-6 bg-muted animate-pulse rounded w-1/2" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-3 border-b border-border">
        <Input
          placeholder="Search components..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-8"
        />
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {sections.map(({ key, label, icon, components }) => {
            const filtered = filterComponents(components);
            if (filtered.length === 0 && searchQuery) return null;
            
            return (
              <TreeNode
                key={key}
                label={label}
                icon={icon}
                defaultOpen={key === 'pages'}
                count={filtered.length}
              >
                {filtered.map((component) => (
                  <ComponentItem
                    key={component.id}
                    component={component}
                    isSelected={selectedComponent?.id === component.id}
                    onClick={() => onSelectComponent(component)}
                  />
                ))}
              </TreeNode>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
