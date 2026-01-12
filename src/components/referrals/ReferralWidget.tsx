import { useState } from "react";
import { useReferrals } from "@/hooks/useReferrals";
import { Button } from "@/components/ui/button";
import { Gift, Copy, CheckCircle2, Users } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Link } from "react-router-dom";

export function ReferralWidget() {
  const { stats, copyReferralLink, loading } = useReferrals();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await copyReferralLink();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return null;
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 relative">
          <Gift className="w-4 h-4 text-amber-500" />
          <span className="hidden sm:inline">Invite</span>
          {(stats?.totalReferrals ?? 0) > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-[10px] font-bold flex items-center justify-center text-primary-foreground">
              {stats?.totalReferrals}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72" align="end">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-amber-500" />
            <h4 className="font-semibold">Invite Friends</h4>
          </div>
          
          <p className="text-sm text-muted-foreground">
            Get <strong className="text-primary">100 credits</strong> for each friend who signs up!
          </p>
          
          <div className="flex items-center gap-2 p-2 rounded-lg bg-muted font-mono text-sm">
            <span className="flex-1 truncate">{stats?.referralCode ?? "..."}</span>
            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={handleCopy}>
              {copied ? (
                <CheckCircle2 className="w-4 h-4 text-green-500" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-1 text-muted-foreground">
              <Users className="w-4 h-4" />
              <span>{stats?.totalReferrals ?? 0} referrals</span>
            </div>
            <Link 
              to="/account?tab=referrals" 
              className="text-primary hover:underline"
            >
              View all →
            </Link>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
