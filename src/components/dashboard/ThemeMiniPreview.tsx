import React from "react";
import { Theme, getForegroundColor, isDarkTheme } from "@/data/themes";

interface ThemeMiniPreviewProps {
  theme: Theme | null;
  className?: string;
}

export function ThemeMiniPreview({ theme, className = "" }: ThemeMiniPreviewProps) {
  if (!theme) {
    return (
      <div className={`rounded-lg border border-dashed border-muted-foreground/30 flex items-center justify-center ${className}`}>
        <p className="text-muted-foreground text-sm text-center px-4">
          Hover over a theme to see a live preview
        </p>
      </div>
    );
  }

  const { primary, secondary, accent, background } = theme.colors;
  const isDark = isDarkTheme(theme);
  const textColor = getForegroundColor(background);
  const mutedTextColor = isDark ? "#A1A1AA" : "#71717A";
  const borderColor = isDark ? "#27272A" : "#E4E4E7";

  return (
    <div
      className={`rounded-lg overflow-hidden border shadow-lg transition-all duration-300 ${className}`}
      style={{ backgroundColor: background, borderColor }}
    >
      {/* Header */}
      <div
        className="h-8 flex items-center px-3 gap-2 border-b"
        style={{ borderColor }}
      >
        <div
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: primary }}
        />
        <div
          className="flex-1 h-2 rounded"
          style={{ backgroundColor: isDark ? "#27272A" : "#E4E4E7" }}
        />
        <div className="flex gap-1">
          <div className="w-2 h-2 rounded-full bg-red-500" />
          <div className="w-2 h-2 rounded-full bg-yellow-500" />
          <div className="w-2 h-2 rounded-full bg-green-500" />
        </div>
      </div>

      {/* Content */}
      <div className="flex h-36">
        {/* Sidebar */}
        <div
          className="w-16 border-r p-2 space-y-2"
          style={{ borderColor }}
        >
          {[primary, secondary, accent].map((color, i) => (
            <div
              key={i}
              className="h-4 rounded"
              style={{ backgroundColor: color, opacity: 1 - i * 0.2 }}
            />
          ))}
          <div className="h-4 rounded" style={{ backgroundColor: mutedTextColor, opacity: 0.3 }} />
          <div className="h-4 rounded" style={{ backgroundColor: mutedTextColor, opacity: 0.2 }} />
        </div>

        {/* Main Content */}
        <div className="flex-1 p-3 space-y-3">
          {/* Title */}
          <div className="flex items-center gap-2">
            <div
              className="h-3 w-24 rounded"
              style={{ backgroundColor: textColor }}
            />
            <div
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: accent }}
            />
          </div>

          {/* Cards */}
          <div className="grid grid-cols-2 gap-2">
            {[primary, secondary].map((color, i) => (
              <div
                key={i}
                className="rounded p-2 space-y-1"
                style={{ backgroundColor: isDark ? "#18181B" : "#F4F4F5", border: `1px solid ${borderColor}` }}
              >
                <div
                  className="h-2 w-10 rounded"
                  style={{ backgroundColor: color }}
                />
                <div
                  className="h-1.5 w-full rounded"
                  style={{ backgroundColor: mutedTextColor, opacity: 0.4 }}
                />
                <div
                  className="h-1.5 w-3/4 rounded"
                  style={{ backgroundColor: mutedTextColor, opacity: 0.3 }}
                />
              </div>
            ))}
          </div>

          {/* Buttons */}
          <div className="flex gap-2">
            <div
              className="h-5 w-14 rounded text-[8px] flex items-center justify-center font-medium"
              style={{ backgroundColor: primary, color: "#FFFFFF" }}
            >
              Primary
            </div>
            <div
              className="h-5 w-14 rounded text-[8px] flex items-center justify-center font-medium border"
              style={{ borderColor: secondary, color: secondary }}
            >
              Secondary
            </div>
            <div
              className="h-5 w-10 rounded"
              style={{ backgroundColor: accent, opacity: 0.3 }}
            />
          </div>
        </div>
      </div>

      {/* Footer */}
      <div
        className="h-6 border-t flex items-center justify-between px-3"
        style={{ borderColor }}
      >
        <div className="flex gap-1">
          {[primary, secondary, accent].map((color, i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
        <div
          className="text-[8px] font-medium"
          style={{ color: mutedTextColor }}
        >
          {theme.name}
        </div>
      </div>
    </div>
  );
}
