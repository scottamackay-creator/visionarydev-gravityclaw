import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, MessageCircle, Users } from 'lucide-react';

interface AgentPersonality {
  name: string;
  title: string;
  catchphrase: string;
  traits: string[];
}

interface AgentStage {
  label: string;
  icon: string;
  color: string;
}

interface AgentPersonalityCardProps {
  personality: AgentPersonality;
  stage?: number;
  stages: Record<number, AgentStage>;
  icon: React.ReactNode;
  commentary?: string;
  collaborations?: { agent: string; count: number }[];
}

export function AgentPersonalityCard({
  personality,
  stage = 1,
  stages,
  icon,
  commentary,
  collaborations = []
}: AgentPersonalityCardProps) {
  const currentStage = stages[stage] || stages[1];
  
  return (
    <Card className="border-2 border-primary/20 bg-gradient-to-br from-background to-muted/30">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-xl ${currentStage.color} text-white`}>
              {icon}
            </div>
            <div>
              <CardTitle className="text-2xl flex items-center gap-2">
                {personality.name}
                <span className="text-lg">{currentStage.icon}</span>
              </CardTitle>
              <p className="text-sm text-muted-foreground">{personality.title}</p>
            </div>
          </div>
          <Badge variant="outline" className={`${currentStage.color} text-white border-0 px-3 py-1`}>
            Stage {stage}: {currentStage.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Catchphrase */}
        <div className="flex items-start gap-2 p-3 bg-primary/5 rounded-lg border border-primary/10">
          <MessageCircle className="w-4 h-4 text-primary mt-0.5 shrink-0" />
          <p className="text-sm italic text-foreground/80">"{personality.catchphrase}"</p>
        </div>

        {/* Personality Traits */}
        <div className="flex flex-wrap gap-2">
          {personality.traits.map((trait, i) => (
            <Badge key={i} variant="secondary" className="text-xs">
              <Sparkles className="w-3 h-3 mr-1" />
              {trait}
            </Badge>
          ))}
        </div>

        {/* AI Commentary */}
        {commentary && (
          <div className="p-3 bg-muted rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Agent Says:</p>
            <p className="text-sm">{commentary}</p>
          </div>
        )}

        {/* Collaborations */}
        {collaborations.length > 0 && (
          <div className="pt-2 border-t">
            <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
              <Users className="w-3 h-3" /> Recent Collaborations
            </p>
            <div className="flex flex-wrap gap-2">
              {collaborations.map((c, i) => (
                <Badge key={i} variant="outline" className="text-xs">
                  {c.agent} ({c.count})
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
