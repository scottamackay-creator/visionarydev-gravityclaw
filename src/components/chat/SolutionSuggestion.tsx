import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Lightbulb, CheckCircle, TrendingUp, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Solution } from "@/hooks/useSolutionKnowledge";

interface SolutionSuggestionProps {
  solution: Solution;
  onApply: (solution: Solution) => void;
  successRate: number;
}

export function SolutionSuggestion({ solution, onApply, successRate }: SolutionSuggestionProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg space-y-2">
      <div className="flex items-start gap-2">
        <div className="w-6 h-6 rounded-md bg-primary/20 flex items-center justify-center shrink-0">
          <Lightbulb className="w-3.5 h-3.5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-xs font-medium text-foreground">Known Solution</span>
            <Badge variant="secondary" className="h-4 text-[10px] px-1.5 gap-1">
              <TrendingUp className="w-2.5 h-2.5" />
              {successRate}% success
            </Badge>
            <Badge variant="outline" className="h-4 text-[10px] px-1.5">
              {solution.problem_category}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground line-clamp-2">
            {solution.problem_description}
          </p>
        </div>
      </div>

      {isExpanded && (
        <div className="pl-8 space-y-2 animate-in slide-in-from-top-2 duration-200">
          <div className="text-xs text-foreground/90 whitespace-pre-wrap">
            {solution.solution_explanation}
          </div>
          {solution.solution_code && (
            <pre className="p-2 bg-muted/50 rounded text-[10px] font-mono overflow-x-auto">
              <code>{solution.solution_code}</code>
            </pre>
          )}
          {solution.affected_files && solution.affected_files.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] text-muted-foreground">Files:</span>
              {solution.affected_files.map((file, i) => (
                <Badge key={i} variant="outline" className="h-4 text-[10px] px-1.5 font-mono">
                  {file}
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex items-center gap-2 pl-8">
        <Button
          size="sm"
          variant="default"
          className="h-6 text-[10px] px-2 gap-1"
          onClick={() => onApply(solution)}
        >
          <CheckCircle className="w-3 h-3" />
          Apply this fix
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-6 text-[10px] px-2 gap-1"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? (
            <>
              <ChevronUp className="w-3 h-3" />
              Less
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3" />
              Details
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
