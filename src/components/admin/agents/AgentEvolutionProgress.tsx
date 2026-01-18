import { Progress } from '@/components/ui/progress';
import { TrendingUp } from 'lucide-react';

interface AgentStage {
  label: string;
  icon: string;
  color: string;
}

interface AgentEvolutionProgressProps {
  currentStage: number;
  totalActions: number;
  successRate: number;
  stages: Record<number, AgentStage>;
}

const STAGE_THRESHOLDS = [0, 100, 500, 2000, 10000];

export function AgentEvolutionProgress({
  currentStage,
  totalActions,
  successRate,
  stages
}: AgentEvolutionProgressProps) {
  const nextStage = Math.min(currentStage + 1, 5);
  const currentThreshold = STAGE_THRESHOLDS[currentStage - 1] || 0;
  const nextThreshold = STAGE_THRESHOLDS[currentStage] || 10000;
  const progressToNext = ((totalActions - currentThreshold) / (nextThreshold - currentThreshold)) * 100;

  return (
    <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">Evolution Progress</span>
        </div>
        <span className="text-xs text-muted-foreground">
          {totalActions.toLocaleString()} / {nextThreshold.toLocaleString()} actions
        </span>
      </div>
      
      <Progress value={Math.min(progressToNext, 100)} className="h-2" />
      
      <div className="flex justify-between text-xs">
        {Object.entries(stages).map(([stageNum, stage]) => (
          <div 
            key={stageNum} 
            className={`flex flex-col items-center ${Number(stageNum) <= currentStage ? 'text-primary' : 'text-muted-foreground'}`}
          >
            <span className="text-lg">{stage.icon}</span>
            <span className="hidden sm:block">{stage.label.split(' ')[0]}</span>
          </div>
        ))}
      </div>
      
      {currentStage < 5 && (
        <p className="text-xs text-center text-muted-foreground">
          {(nextThreshold - totalActions).toLocaleString()} actions until {stages[nextStage]?.label}
        </p>
      )}
    </div>
  );
}
