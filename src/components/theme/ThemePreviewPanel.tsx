import { ThemeColors, generateThemeCSS, isDarkTheme } from "@/data/themes";
import { cn } from "@/lib/utils";

interface ThemePreviewPanelProps {
  colors: ThemeColors | null;
  themeName?: string;
  className?: string;
}

export function ThemePreviewPanel({ colors, themeName, className }: ThemePreviewPanelProps) {
  if (!colors) {
    return (
      <div className={cn("flex items-center justify-center bg-muted/50 rounded-lg", className)}>
        <p className="text-sm text-muted-foreground">Select a theme to preview</p>
      </div>
    );
  }

  const cssVars = generateThemeCSS(colors);
  const isDark = isDarkTheme({ colors } as any);

  return (
    <div 
      className={cn("rounded-lg overflow-hidden border", className)}
      style={{
        ...Object.fromEntries(
          Object.entries(cssVars).map(([key, value]) => [key, value])
        ),
        backgroundColor: colors.background,
        color: isDark ? '#fafafa' : '#0a0a0a'
      }}
    >
      {/* Mini App Preview */}
      <div className="h-full flex flex-col">
        {/* Header */}
        <div 
          className="h-10 flex items-center justify-between px-3 border-b"
          style={{ 
            backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
            borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'
          }}
        >
          <div className="flex items-center gap-2">
            <div 
              className="w-5 h-5 rounded"
              style={{ 
                background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})` 
              }}
            />
            <span className="text-xs font-medium">{themeName || 'Preview'}</span>
          </div>
          <div className="flex gap-1.5">
            <div 
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: colors.accent }}
            />
            <div 
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: colors.secondary }}
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-3 space-y-3">
          {/* Hero Card */}
          <div 
            className="p-3 rounded-lg"
            style={{ 
              background: `linear-gradient(135deg, ${colors.primary}20, ${colors.secondary}20)`,
              border: `1px solid ${colors.primary}30`
            }}
          >
            <div 
              className="h-2 w-16 rounded mb-2"
              style={{ backgroundColor: colors.primary }}
            />
            <div 
              className="h-1.5 w-full rounded opacity-60 mb-1"
              style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.2)' }}
            />
            <div 
              className="h-1.5 w-3/4 rounded opacity-40"
              style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.2)' }}
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-2">
            <div 
              className="h-6 px-3 rounded-md flex items-center justify-center"
              style={{ backgroundColor: colors.primary }}
            >
              <span 
                className="text-[10px] font-medium"
                style={{ color: isDark ? colors.background : '#fff' }}
              >
                Primary
              </span>
            </div>
            <div 
              className="h-6 px-3 rounded-md flex items-center justify-center"
              style={{ 
                backgroundColor: 'transparent',
                border: `1px solid ${colors.secondary}`
              }}
            >
              <span 
                className="text-[10px] font-medium"
                style={{ color: colors.secondary }}
              >
                Secondary
              </span>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-2 gap-2">
            {[colors.primary, colors.secondary, colors.accent, colors.primary].map((color, i) => (
              <div 
                key={i}
                className="h-12 rounded-md flex items-end p-2"
                style={{ 
                  backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                  borderLeft: `3px solid ${color}`
                }}
              >
                <div 
                  className="h-1 w-8 rounded"
                  style={{ backgroundColor: color, opacity: 0.7 }}
                />
              </div>
            ))}
          </div>

          {/* Color Swatches */}
          <div className="flex gap-1.5 justify-center pt-2">
            {Object.entries(colors).map(([key, value]) => (
              <div key={key} className="text-center">
                <div 
                  className="w-8 h-8 rounded-lg shadow-sm"
                  style={{ backgroundColor: value }}
                />
                <span 
                  className="text-[8px] mt-1 block capitalize"
                  style={{ opacity: 0.6 }}
                >
                  {key.slice(0, 3)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
