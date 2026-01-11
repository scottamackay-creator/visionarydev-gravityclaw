import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Smartphone, Tablet, Monitor } from "lucide-react";

export type DeviceType = "mobile" | "tablet" | "desktop";

interface DeviceFrameProps {
  device: DeviceType;
  children: ReactNode;
  className?: string;
  showFrame?: boolean;
}

const DEVICE_SPECS: Record<DeviceType, { 
  width: number; 
  height: number; 
  label: string;
  icon: typeof Smartphone;
  frameClass: string;
}> = {
  mobile: {
    width: 375,
    height: 667,
    label: "iPhone SE",
    icon: Smartphone,
    frameClass: "rounded-[2.5rem] p-2 bg-zinc-900",
  },
  tablet: {
    width: 768,
    height: 1024,
    label: "iPad",
    icon: Tablet,
    frameClass: "rounded-[1.5rem] p-3 bg-zinc-900",
  },
  desktop: {
    width: 1920,
    height: 1080,
    label: "Desktop",
    icon: Monitor,
    frameClass: "",
  },
};

export function DeviceFrame({ 
  device, 
  children, 
  className,
  showFrame = true 
}: DeviceFrameProps) {
  const spec = DEVICE_SPECS[device];
  const Icon = spec.icon;

  if (device === "desktop" || !showFrame) {
    return (
      <div className={cn("w-full h-full", className)}>
        {children}
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center justify-center h-full", className)}>
      {/* Device Label */}
      <div className="flex items-center gap-2 mb-3 text-xs text-muted-foreground">
        <Icon className="w-3.5 h-3.5" />
        <span>{spec.label}</span>
        <span className="text-muted-foreground/50">
          {spec.width} × {spec.height}
        </span>
      </div>

      {/* Device Frame */}
      <div 
        className={cn(
          "relative shadow-2xl",
          spec.frameClass
        )}
        style={{
          maxWidth: spec.width + 24,
          width: "100%",
        }}
      >
        {/* Notch for mobile */}
        {device === "mobile" && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 w-20 h-5 bg-zinc-900 rounded-full z-10" />
        )}

        {/* Screen */}
        <div 
          className={cn(
            "bg-white overflow-hidden",
            device === "mobile" && "rounded-[2rem]",
            device === "tablet" && "rounded-[1rem]"
          )}
          style={{
            aspectRatio: `${spec.width} / ${spec.height}`,
          }}
        >
          {children}
        </div>

        {/* Home indicator for mobile */}
        {device === "mobile" && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-28 h-1 bg-white/30 rounded-full" />
        )}
      </div>
    </div>
  );
}

export function DeviceSelector({ 
  value, 
  onChange,
  className 
}: { 
  value: DeviceType; 
  onChange: (device: DeviceType) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-1 p-1 rounded-lg bg-muted/50", className)}>
      {(Object.keys(DEVICE_SPECS) as DeviceType[]).map((deviceType) => {
        const spec = DEVICE_SPECS[deviceType];
        const Icon = spec.icon;
        const isActive = value === deviceType;

        return (
          <button
            key={deviceType}
            onClick={() => onChange(deviceType)}
            className={cn(
              "p-1.5 rounded-md transition-colors",
              isActive 
                ? "bg-background text-foreground shadow-sm" 
                : "text-muted-foreground hover:text-foreground"
            )}
            title={spec.label}
          >
            <Icon className="w-4 h-4" />
          </button>
        );
      })}
    </div>
  );
}
