import { useRef, useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Map, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CodeMiniMapProps {
  code: string;
  visibleStart: number;
  visibleEnd: number;
  onNavigate: (line: number) => void;
  className?: string;
}

export function CodeMiniMap({ 
  code, 
  visibleStart, 
  visibleEnd, 
  onNavigate,
  className 
}: CodeMiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  
  const lines = code.split('\n');
  const totalLines = lines.length;
  
  // Color coding for different code sections
  const getLineColor = useCallback((line: string): string => {
    const trimmed = line.trim();
    if (trimmed.startsWith('<style') || trimmed.startsWith('</style')) return 'rgba(168, 85, 247, 0.6)'; // Purple for style tags
    if (trimmed.startsWith('<script') || trimmed.startsWith('</script')) return 'rgba(234, 179, 8, 0.6)'; // Yellow for script tags
    if (trimmed.startsWith('function') || trimmed.startsWith('const') || trimmed.startsWith('let')) return 'rgba(234, 179, 8, 0.5)';
    if (trimmed.startsWith('@media') || trimmed.startsWith('@keyframes')) return 'rgba(168, 85, 247, 0.5)';
    if (trimmed.startsWith('<')) return 'rgba(59, 130, 246, 0.5)'; // Blue for HTML
    if (trimmed.startsWith('.') || trimmed.startsWith('#') || trimmed.includes('{')) return 'rgba(168, 85, 247, 0.4)'; // Purple for CSS
    return 'rgba(156, 163, 175, 0.3)'; // Gray for other
  }, []);
  
  // Draw the minimap
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || collapsed) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const width = canvas.width;
    const height = canvas.height;
    const lineHeight = Math.max(1, height / totalLines);
    
    // Clear canvas
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(0, 0, width, height);
    
    // Draw lines
    lines.forEach((line, idx) => {
      if (!line.trim()) return;
      
      const y = idx * lineHeight;
      const lineWidth = Math.min(width, (line.length / 80) * width);
      
      ctx.fillStyle = getLineColor(line);
      ctx.fillRect(0, y, lineWidth, Math.max(1, lineHeight - 0.5));
    });
    
    // Draw viewport indicator
    const viewportTop = (visibleStart / totalLines) * height;
    const viewportHeight = ((visibleEnd - visibleStart) / totalLines) * height;
    
    ctx.strokeStyle = 'rgba(var(--primary), 0.8)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, viewportTop, width, viewportHeight);
    
    ctx.fillStyle = 'rgba(var(--primary), 0.1)';
    ctx.fillRect(0, viewportTop, width, viewportHeight);
  }, [code, lines, totalLines, visibleStart, visibleEnd, collapsed, getLineColor]);
  
  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const clickedLine = Math.floor((y / rect.height) * totalLines) + 1;
    
    onNavigate(clickedLine);
  }, [totalLines, onNavigate]);
  
  const handleMouseDown = useCallback(() => {
    setIsDragging(true);
  }, []);
  
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    handleClick(e);
  }, [isDragging, handleClick]);
  
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);
  
  if (collapsed) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className="absolute right-0 top-1/2 -translate-y-1/2 h-8 w-6 rounded-l-md rounded-r-none bg-muted/50"
        onClick={() => setCollapsed(false)}
        title="Show mini-map"
      >
        <ChevronLeft className="w-3 h-3" />
      </Button>
    );
  }
  
  return (
    <div 
      ref={containerRef}
      className={cn(
        "absolute right-0 top-0 bottom-0 w-20 bg-muted/30 border-l border-border/50 flex flex-col",
        className
      )}
    >
      <div className="flex items-center justify-between px-1 py-0.5 border-b border-border/30">
        <Map className="w-3 h-3 text-muted-foreground" />
        <Button
          variant="ghost"
          size="icon"
          className="h-5 w-5"
          onClick={() => setCollapsed(true)}
        >
          <ChevronRight className="w-3 h-3" />
        </Button>
      </div>
      <canvas
        ref={canvasRef}
        width={80}
        height={400}
        className="flex-1 cursor-pointer"
        onClick={handleClick}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      <div className="px-1 py-0.5 text-[9px] text-muted-foreground text-center border-t border-border/30">
        {totalLines} lines
      </div>
    </div>
  );
}
