import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Check, X, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const cloudFeatures = [
  { name: "Hosted Sites", free: "1", starter: "5", pro: "25", business: "50", enterprise: "Unlimited" },
  { name: "Bandwidth", free: "10 GB", starter: "100 GB", pro: "500 GB", business: "2 TB", enterprise: "Unlimited" },
  { name: "Build Minutes", free: "100", starter: "500", pro: "2,000", business: "5,000", enterprise: "Unlimited" },
  { name: "Edge Function Calls", free: "10K", starter: "100K", pro: "500K", business: "2M", enterprise: "Unlimited" },
  { name: "Storage", free: "1 GB", starter: "5 GB", pro: "25 GB", business: "100 GB", enterprise: "Unlimited" },
  { name: "Custom Domains", free: "0", starter: "3", pro: "10", business: "50", enterprise: "Unlimited" },
  { name: "CDN Type", free: "Standard", starter: "Standard", pro: "Priority", business: "Priority", enterprise: "Dedicated" },
  { name: "SLA", free: "-", starter: "-", pro: "99.5%", business: "99.9%", enterprise: "99.99%" },
  { name: "Backups", free: "None", starter: "Weekly", pro: "Daily", business: "Hourly", enterprise: "Continuous" },
  { name: "Analytics Retention", free: "7 days", starter: "30 days", pro: "90 days", business: "1 year", enterprise: "Unlimited" },
  { name: "SSL Certificates", free: true, starter: true, pro: true, business: true, enterprise: true },
  { name: "DDoS Protection", free: true, starter: true, pro: true, business: true, enterprise: true },
  { name: "Global CDN", free: true, starter: true, pro: true, business: true, enterprise: true },
];

const tiers = ["free", "starter", "pro", "business", "enterprise"] as const;
const tierLabels = {
  free: "Free",
  starter: "Starter",
  pro: "Pro",
  business: "Business",
  enterprise: "Enterprise",
};

function renderValue(value: string | boolean) {
  if (typeof value === "boolean") {
    return value ? (
      <Check className="w-4 h-4 text-green-500 mx-auto" />
    ) : (
      <X className="w-4 h-4 text-muted-foreground mx-auto" />
    );
  }
  if (value === "-") {
    return <Minus className="w-4 h-4 text-muted-foreground mx-auto" />;
  }
  return <span className="text-sm">{value}</span>;
}

export function CloudFeaturesTable() {
  return (
    <div className="rounded-lg border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="w-[200px] font-semibold">Cloud Feature</TableHead>
            {tiers.map((tier) => (
              <TableHead key={tier} className="text-center">
                <div className="flex flex-col items-center gap-1">
                  <span className="font-semibold">{tierLabels[tier]}</span>
                  {tier === "pro" && (
                    <Badge className="text-xs" variant="default">Popular</Badge>
                  )}
                  {tier === "business" && (
                    <Badge className="text-xs bg-emerald-600">Teams</Badge>
                  )}
                </div>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {cloudFeatures.map((feature, index) => (
            <TableRow 
              key={feature.name}
              className={cn(index % 2 === 0 && "bg-muted/20")}
            >
              <TableCell className="font-medium">{feature.name}</TableCell>
              {tiers.map((tier) => (
                <TableCell key={tier} className="text-center">
                  {renderValue(feature[tier])}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
