import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Star,
  StarOff,
  MoreHorizontal,
  Download,
  Pencil,
  Trash2,
  Share2,
  Copy,
  FileCode,
  Palette,
  Code,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CodeSnippet } from '@/hooks/useCodeSnippets';
import { format } from 'date-fns';

interface SnippetCardProps {
  snippet: CodeSnippet;
  onInsert: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleFavorite: () => void;
  onShare?: () => void;
}

const LANGUAGE_ICONS = {
  html: FileCode,
  css: Palette,
  javascript: Code,
};

const LANGUAGE_COLORS = {
  html: 'bg-blue-500/10 text-blue-600 border-blue-500/30',
  css: 'bg-purple-500/10 text-purple-600 border-purple-500/30',
  javascript: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30',
};

export function SnippetCard({
  snippet,
  onInsert,
  onEdit,
  onDelete,
  onToggleFavorite,
  onShare,
}: SnippetCardProps) {
  const Icon = LANGUAGE_ICONS[snippet.language];
  
  return (
    <div className="border border-border rounded-lg p-3 hover:border-primary/30 transition-colors group bg-card/50">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-medium text-sm truncate">{snippet.name}</h4>
            {snippet.isPublic && (
              <Badge variant="outline" className="text-[10px]">Public</Badge>
            )}
          </div>
          {snippet.description && (
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
              {snippet.description}
            </p>
          )}
        </div>
        
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0"
          onClick={onToggleFavorite}
        >
          {snippet.isFavorite ? (
            <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
          ) : (
            <StarOff className="w-4 h-4 text-muted-foreground" />
          )}
        </Button>
      </div>
      
      {/* Code preview */}
      <div className="bg-muted/30 rounded px-2 py-1.5 mb-2 font-mono text-[10px] text-muted-foreground line-clamp-2 overflow-hidden">
        {snippet.code.substring(0, 100)}
        {snippet.code.length > 100 && '...'}
      </div>
      
      {/* Tags and metadata */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 flex-wrap">
          <Badge variant="outline" className={cn('text-[10px] gap-1', LANGUAGE_COLORS[snippet.language])}>
            <Icon className="w-2.5 h-2.5" />
            {snippet.language.toUpperCase()}
          </Badge>
          {snippet.tags.slice(0, 2).map(tag => (
            <Badge key={tag} variant="secondary" className="text-[10px]">
              {tag}
            </Badge>
          ))}
        </div>
        
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            size="sm"
            className="h-6 text-xs px-2"
            onClick={onInsert}
          >
            <Copy className="w-3 h-3 mr-1" />
            Insert
          </Button>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-6 w-6">
                <MoreHorizontal className="w-3.5 h-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={onEdit} className="gap-2 text-xs">
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </DropdownMenuItem>
              {onShare && (
                <DropdownMenuItem onClick={onShare} className="gap-2 text-xs">
                  <Share2 className="w-3.5 h-3.5" />
                  Share
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={onDelete} 
                className="gap-2 text-xs text-destructive focus:text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* Usage stats */}
      <div className="mt-2 pt-2 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground">
        <span>Used {snippet.usageCount} times</span>
        {snippet.lastUsedAt && (
          <span>Last: {format(new Date(snippet.lastUsedAt), 'MMM d')}</span>
        )}
      </div>
    </div>
  );
}
