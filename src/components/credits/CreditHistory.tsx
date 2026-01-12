import { useCredits } from "@/hooks/useCredits";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  ArrowDownCircle, 
  ArrowUpCircle, 
  Gift, 
  CreditCard,
  RefreshCw,
  Undo2
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const TYPE_CONFIG = {
  consumption: {
    icon: ArrowDownCircle,
    color: "text-red-500",
    bgColor: "bg-red-500/10",
    label: "Used",
  },
  purchase: {
    icon: CreditCard,
    color: "text-green-500",
    bgColor: "bg-green-500/10",
    label: "Purchased",
  },
  bonus: {
    icon: Gift,
    color: "text-amber-500",
    bgColor: "bg-amber-500/10",
    label: "Bonus",
  },
  subscription: {
    icon: RefreshCw,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    label: "Subscription",
  },
  rollover: {
    icon: RefreshCw,
    color: "text-purple-500",
    bgColor: "bg-purple-500/10",
    label: "Rollover",
  },
  refund: {
    icon: Undo2,
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/10",
    label: "Refund",
  },
};

export function CreditHistory() {
  const { transactions, loading } = useCredits();

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Credit History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse flex items-center gap-3">
                <div className="w-8 h-8 bg-muted rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-1/2" />
                  <div className="h-3 bg-muted rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Credit History</CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[300px] pr-4">
          {transactions.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No credit transactions yet
            </p>
          ) : (
            <div className="space-y-3">
              {transactions.map((tx) => {
                const config = TYPE_CONFIG[tx.type as keyof typeof TYPE_CONFIG] || TYPE_CONFIG.consumption;
                const Icon = config.icon;
                const isPositive = tx.amount > 0;

                return (
                  <div key={tx.id} className="flex items-center gap-3 py-2">
                    <div className={`p-2 rounded-full ${config.bgColor}`}>
                      <Icon className={`w-4 h-4 ${config.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {tx.description || config.label}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(tx.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    <Badge 
                      variant="outline" 
                      className={isPositive ? 'text-green-600 border-green-600/30' : 'text-red-600 border-red-600/30'}
                    >
                      {isPositive ? '+' : ''}{tx.amount}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
