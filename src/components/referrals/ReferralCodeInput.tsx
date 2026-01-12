import { useState } from "react";
import { useReferrals } from "@/hooks/useReferrals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Gift, CheckCircle2 } from "lucide-react";

interface ReferralCodeInputProps {
  onSuccess?: () => void;
  compact?: boolean;
}

export function ReferralCodeInput({ onSuccess, compact = false }: ReferralCodeInputProps) {
  const { applyReferralCode, stats } = useReferrals();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState(false);

  // Don't show if user was already referred
  if (stats?.referredBy) {
    return (
      <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 text-green-600 text-sm">
        <CheckCircle2 className="w-4 h-4" />
        <span>Referral bonus applied!</span>
      </div>
    );
  }

  const handleApply = async () => {
    if (!code.trim()) return;
    
    setLoading(true);
    const success = await applyReferralCode(code.trim());
    setLoading(false);
    
    if (success) {
      setApplied(true);
      onSuccess?.();
    }
  };

  if (applied) {
    return (
      <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 text-green-600 text-sm">
        <CheckCircle2 className="w-4 h-4" />
        <span>Referral code applied! You received 50 bonus credits.</span>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <Input
          placeholder="Referral code (optional)"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className="h-9 font-mono uppercase"
          maxLength={8}
        />
        <Button
          size="sm"
          variant="outline"
          onClick={handleApply}
          disabled={loading || !code.trim()}
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Apply"}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-4 rounded-lg border bg-muted/50">
      <div className="flex items-center gap-2">
        <Gift className="w-4 h-4 text-primary" />
        <Label className="text-sm font-medium">Have a referral code?</Label>
      </div>
      <div className="flex items-center gap-2">
        <Input
          placeholder="Enter code (e.g., ABC12345)"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className="font-mono uppercase"
          maxLength={8}
        />
        <Button
          onClick={handleApply}
          disabled={loading || !code.trim()}
          className="gap-2"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Gift className="w-4 h-4" />
              Apply
            </>
          )}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Apply a friend's code to get 50 bonus credits!
      </p>
    </div>
  );
}
