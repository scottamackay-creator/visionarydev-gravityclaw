import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bug, AlertTriangle, AlertCircle, Info, Loader2 } from "lucide-react";
import { useBugReports, type BugSeverity, BUG_REWARDS } from "@/hooks/useBugReports";
import { cn } from "@/lib/utils";

interface BugReportFormProps {
  cohortId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const severityConfig: Record<BugSeverity, { 
  icon: typeof AlertTriangle; 
  color: string; 
  label: string;
  description: string;
}> = {
  critical: {
    icon: AlertTriangle,
    color: "text-red-500",
    label: "Critical",
    description: "App crashes, data loss, security issues",
  },
  high: {
    icon: AlertCircle,
    color: "text-orange-500",
    label: "High",
    description: "Major feature broken, significant UX issue",
  },
  medium: {
    icon: Bug,
    color: "text-yellow-500",
    label: "Medium",
    description: "Feature works but has issues",
  },
  low: {
    icon: Info,
    color: "text-blue-500",
    label: "Low",
    description: "Minor visual or text issues",
  },
};

const affectedAreas = [
  "Authentication",
  "Dashboard",
  "Projects",
  "Chat/AI",
  "Editor",
  "Templates",
  "Billing",
  "Settings",
  "Admin Panel",
  "Performance",
  "Other",
];

export function BugReportForm({ cohortId, onSuccess, onCancel }: BugReportFormProps) {
  const { submitReport, submitting } = useBugReports();
  
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stepsToReproduce, setStepsToReproduce] = useState("");
  const [expectedBehavior, setExpectedBehavior] = useState("");
  const [actualBehavior, setActualBehavior] = useState("");
  const [severity, setSeverity] = useState<BugSeverity>("medium");
  const [affectedArea, setAffectedArea] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const success = await submitReport({
      title,
      description,
      steps_to_reproduce: stepsToReproduce,
      expected_behavior: expectedBehavior,
      actual_behavior: actualBehavior,
      severity,
      affected_area: affectedArea,
      cohort_id: cohortId,
    });

    if (success) {
      // Reset form
      setTitle("");
      setDescription("");
      setStepsToReproduce("");
      setExpectedBehavior("");
      setActualBehavior("");
      setSeverity("medium");
      setAffectedArea("");
      onSuccess?.();
    }
  };

  const rewards = BUG_REWARDS[severity];

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bug className="w-5 h-5 text-green-500" />
          Submit Bug Report
        </CardTitle>
        <CardDescription>
          Help us improve by reporting bugs. Earn credits when your report is confirmed!
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Bug Title *</Label>
            <Input
              id="title"
              placeholder="Brief description of the bug"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          {/* Severity Selection */}
          <div className="space-y-2">
            <Label>Severity *</Label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {(Object.entries(severityConfig) as [BugSeverity, typeof severityConfig.critical][]).map(
                ([key, config]) => {
                  const Icon = config.icon;
                  const isSelected = severity === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSeverity(key)}
                      className={cn(
                        "flex flex-col items-center gap-1 p-3 rounded-lg border transition-all",
                        isSelected
                          ? "border-primary bg-primary/10"
                          : "border-border hover:border-primary/50"
                      )}
                    >
                      <Icon className={cn("w-5 h-5", config.color)} />
                      <span className="text-sm font-medium">{config.label}</span>
                      <span className="text-xs text-muted-foreground text-center">
                        {BUG_REWARDS[key].credits} credits
                      </span>
                    </button>
                  );
                }
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {severityConfig[severity].description}
            </p>
          </div>

          {/* Affected Area */}
          <div className="space-y-2">
            <Label htmlFor="area">Affected Area</Label>
            <Select value={affectedArea} onValueChange={setAffectedArea}>
              <SelectTrigger>
                <SelectValue placeholder="Select area affected" />
              </SelectTrigger>
              <SelectContent>
                {affectedAreas.map((area) => (
                  <SelectItem key={area} value={area}>
                    {area}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Detailed Description *</Label>
            <Textarea
              id="description"
              placeholder="Describe the bug in detail. What happened? When did it occur?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              required
            />
          </div>

          {/* Steps to Reproduce */}
          <div className="space-y-2">
            <Label htmlFor="steps">Steps to Reproduce</Label>
            <Textarea
              id="steps"
              placeholder="1. Go to...&#10;2. Click on...&#10;3. See error..."
              value={stepsToReproduce}
              onChange={(e) => setStepsToReproduce(e.target.value)}
              rows={3}
            />
          </div>

          {/* Expected vs Actual */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="expected">Expected Behavior</Label>
              <Textarea
                id="expected"
                placeholder="What should happen?"
                value={expectedBehavior}
                onChange={(e) => setExpectedBehavior(e.target.value)}
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="actual">Actual Behavior</Label>
              <Textarea
                id="actual"
                placeholder="What actually happened?"
                value={actualBehavior}
                onChange={(e) => setActualBehavior(e.target.value)}
                rows={2}
              />
            </div>
          </div>

          {/* Rewards Preview */}
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Potential Reward (if confirmed)</span>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{rewards.credits} Credits</Badge>
                <Badge variant="outline">{rewards.xp} XP</Badge>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" disabled={submitting || !title || !description} className="flex-1">
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Bug className="w-4 h-4 mr-2" />
                  Submit Bug Report
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
