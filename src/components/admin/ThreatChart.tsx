import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, BarChart, Bar } from "recharts";
import { format, parseISO, startOfHour, subDays, eachHourOfInterval } from "date-fns";
import { useMemo } from "react";

interface ThreatChartProps {
  events: Array<{
    created_at: string;
    severity: string;
    event_type: string;
  }>;
}

const chartConfig = {
  critical: {
    label: "Critical",
    color: "hsl(0, 84%, 60%)",
  },
  high: {
    label: "High",
    color: "hsl(25, 95%, 53%)",
  },
  medium: {
    label: "Medium",
    color: "hsl(48, 96%, 53%)",
  },
  low: {
    label: "Low",
    color: "hsl(142, 76%, 36%)",
  },
};

export function ThreatTrendChart({ events }: ThreatChartProps) {
  const chartData = useMemo(() => {
    const now = new Date();
    const start = subDays(now, 7);
    const hours = eachHourOfInterval({ start, end: now });

    // Create a map of hour -> counts
    const hourlyData = new Map<string, { critical: number; high: number; medium: number; low: number }>();

    hours.forEach((hour) => {
      hourlyData.set(format(hour, "yyyy-MM-dd HH:00"), {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
      });
    });

    events.forEach((event) => {
      const hourKey = format(startOfHour(parseISO(event.created_at)), "yyyy-MM-dd HH:00");
      const existing = hourlyData.get(hourKey);
      if (existing) {
        existing[event.severity as keyof typeof existing]++;
      }
    });

    // Convert to array and aggregate by day for cleaner display
    const dailyData = new Map<string, { date: string; total: number; critical: number; high: number; medium: number; low: number }>();

    hourlyData.forEach((counts, hourKey) => {
      const dayKey = hourKey.slice(0, 10);
      const existing = dailyData.get(dayKey) || {
        date: dayKey,
        total: 0,
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
      };
      existing.total += counts.critical + counts.high + counts.medium + counts.low;
      existing.critical += counts.critical;
      existing.high += counts.high;
      existing.medium += counts.medium;
      existing.low += counts.low;
      dailyData.set(dayKey, existing);
    });

    return Array.from(dailyData.values()).map((d) => ({
      ...d,
      displayDate: format(parseISO(d.date), "MMM d"),
    }));
  }, [events]);

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-lg font-medium text-foreground">Threat Trend (7 Days)</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[200px] w-full">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="criticalGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(0, 84%, 60%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(0, 84%, 60%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="highGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(25, 95%, 53%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(25, 95%, 53%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="displayDate"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
              width={30}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="critical"
              stackId="1"
              stroke="hsl(0, 84%, 60%)"
              fill="url(#criticalGradient)"
            />
            <Area
              type="monotone"
              dataKey="high"
              stackId="1"
              stroke="hsl(25, 95%, 53%)"
              fill="url(#highGradient)"
            />
            <Area
              type="monotone"
              dataKey="medium"
              stackId="1"
              stroke="hsl(48, 96%, 53%)"
              fill="hsl(48, 96%, 53%, 0.1)"
            />
            <Area
              type="monotone"
              dataKey="low"
              stackId="1"
              stroke="hsl(142, 76%, 36%)"
              fill="hsl(142, 76%, 36%, 0.1)"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

export function SeverityDistributionChart({ 
  severityCounts 
}: { 
  severityCounts: { critical: number; high: number; medium: number; low: number } 
}) {
  const data = [
    { name: "Critical", value: severityCounts.critical, fill: "hsl(0, 84%, 60%)" },
    { name: "High", value: severityCounts.high, fill: "hsl(25, 95%, 53%)" },
    { name: "Medium", value: severityCounts.medium, fill: "hsl(48, 96%, 53%)" },
    { name: "Low", value: severityCounts.low, fill: "hsl(142, 76%, 36%)" },
  ];

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-lg font-medium text-foreground">Severity Distribution (24h)</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[200px] w-full">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 10, left: 60, bottom: 0 }}>
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="name"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
