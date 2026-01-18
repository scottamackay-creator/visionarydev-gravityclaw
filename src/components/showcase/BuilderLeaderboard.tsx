import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useShowcase } from "@/hooks/useShowcase";
import { Trophy, Crown, Medal, Award, Eye, ThumbsUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface BuilderLeaderboardProps {
  limit?: number;
  compact?: boolean;
}

const rankConfig = [
  { icon: Crown, colors: 'text-yellow-500 bg-yellow-500/10' },
  { icon: Medal, colors: 'text-gray-400 bg-gray-400/10' },
  { icon: Award, colors: 'text-amber-600 bg-amber-600/10' },
];

export const BuilderLeaderboard = ({ limit = 10, compact = false }: BuilderLeaderboardProps) => {
  const { fetchLeaderboard, leaderboard, loading } = useShowcase();

  useEffect(() => {
    fetchLeaderboard(limit);
  }, [limit]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" />
            Top Builders
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="w-8 h-8 rounded-full bg-muted" />
                <div className="flex-1">
                  <div className="h-4 bg-muted rounded w-24 mb-1" />
                  <div className="h-3 bg-muted rounded w-16" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (leaderboard.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className={compact ? 'pb-2' : undefined}>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Trophy className="w-5 h-5 text-primary" />
          Top Builders
        </CardTitle>
      </CardHeader>
      <CardContent className={compact ? 'pt-0' : undefined}>
        <div className="space-y-3">
          {leaderboard.map((builder, index) => {
            const RankIcon = rankConfig[index]?.icon || null;
            const rankColors = rankConfig[index]?.colors || 'text-muted-foreground bg-muted';

            return (
              <div
                key={builder.user_id}
                className={cn(
                  "flex items-center gap-3 p-2 rounded-lg transition-colors",
                  index < 3 && "bg-muted/50"
                )}
              >
                {/* Rank */}
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                  rankColors
                )}>
                  {RankIcon ? (
                    <RankIcon className="w-4 h-4" />
                  ) : (
                    <span className="text-sm font-medium">{index + 1}</span>
                  )}
                </div>

                {/* Avatar & Name */}
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={builder.avatar_url || undefined} />
                    <AvatarFallback className="text-xs">
                      {builder.builder_name?.charAt(0).toUpperCase() || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">
                      {builder.builder_name || 'Anonymous Builder'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {builder.showcase_count} project{builder.showcase_count !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>

                {/* Stats */}
                {!compact && (
                  <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0">
                    <span className="flex items-center gap-1" title="Average Score">
                      <Trophy className="w-3 h-3" />
                      {builder.avg_score}%
                    </span>
                    <span className="flex items-center gap-1" title="Total Upvotes">
                      <ThumbsUp className="w-3 h-3" />
                      {builder.total_upvotes}
                    </span>
                    <span className="flex items-center gap-1" title="Total Views">
                      <Eye className="w-3 h-3" />
                      {builder.total_views}
                    </span>
                  </div>
                )}

                {/* Score badge */}
                <div className="shrink-0 bg-primary/10 text-primary text-xs font-medium px-2 py-1 rounded-full">
                  {builder.avg_score}%
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};
