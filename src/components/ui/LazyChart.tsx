import React, { Suspense, lazy } from "react";
import { Loader2 } from "lucide-react";
import type {
  LineChart as LineChartType,
  BarChart as BarChartType,
  AreaChart as AreaChartType,
  PieChart as PieChartType,
  ResponsiveContainer as ResponsiveContainerType,
  CartesianGrid as CartesianGridType,
  XAxis as XAxisType,
  YAxis as YAxisType,
  Tooltip as TooltipType,
  Line as LineType,
  Bar as BarType,
  Area as AreaType,
  Pie as PieType,
  Cell as CellType,
  Legend as LegendType,
} from "recharts";

// Loading skeleton for charts
function ChartSkeleton({ className }: { className?: string }) {
  return (
    <div className={`w-full h-full min-h-[200px] flex items-center justify-center bg-muted/20 rounded-lg border border-border/50 ${className || ''}`}>
      <div className="flex flex-col items-center gap-2 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="text-sm">Loading chart...</span>
      </div>
    </div>
  );
}

// Export lazy-loaded chart components with proper typing
export const LazyLineChart = lazy(() =>
  import("recharts").then((m) => ({ default: m.LineChart }))
) as unknown as typeof LineChartType;

export const LazyBarChart = lazy(() =>
  import("recharts").then((m) => ({ default: m.BarChart }))
) as unknown as typeof BarChartType;

export const LazyAreaChart = lazy(() =>
  import("recharts").then((m) => ({ default: m.AreaChart }))
) as unknown as typeof AreaChartType;

export const LazyPieChart = lazy(() =>
  import("recharts").then((m) => ({ default: m.PieChart }))
) as unknown as typeof PieChartType;

export const LazyResponsiveContainer = lazy(() =>
  import("recharts").then((m) => ({ default: m.ResponsiveContainer }))
) as unknown as typeof ResponsiveContainerType;

export const LazyCartesianGrid = lazy(() =>
  import("recharts").then((m) => ({ default: m.CartesianGrid }))
) as unknown as typeof CartesianGridType;

export const LazyXAxis = lazy(() =>
  import("recharts").then((m) => ({ default: m.XAxis }))
) as unknown as typeof XAxisType;

export const LazyYAxis = lazy(() =>
  import("recharts").then((m) => ({ default: m.YAxis }))
) as unknown as typeof YAxisType;

export const LazyTooltip = lazy(() =>
  import("recharts").then((m) => ({ default: m.Tooltip }))
) as unknown as typeof TooltipType;

export const LazyLine = lazy(() =>
  import("recharts").then((m) => ({ default: m.Line }))
) as unknown as typeof LineType;

export const LazyBar = lazy(() =>
  import("recharts").then((m) => ({ default: m.Bar }))
) as unknown as typeof BarType;

export const LazyArea = lazy(() =>
  import("recharts").then((m) => ({ default: m.Area }))
) as unknown as typeof AreaType;

export const LazyPie = lazy(() =>
  import("recharts").then((m) => ({ default: m.Pie }))
) as unknown as typeof PieType;

export const LazyCell = lazy(() =>
  import("recharts").then((m) => ({ default: m.Cell }))
) as unknown as typeof CellType;

export const LazyLegend = lazy(() =>
  import("recharts").then((m) => ({ default: m.Legend }))
) as unknown as typeof LegendType;

// Re-export the skeleton for custom usage
export { ChartSkeleton };

// Wrapper component with Suspense for chart containers
interface LazyChartContainerProps {
  children: React.ReactNode;
  className?: string;
  fallback?: React.ReactNode;
}

export function LazyChartContainer({ 
  children, 
  className,
  fallback 
}: LazyChartContainerProps) {
  return (
    <Suspense fallback={fallback || <ChartSkeleton className={className} />}>
      {children}
    </Suspense>
  );
}
