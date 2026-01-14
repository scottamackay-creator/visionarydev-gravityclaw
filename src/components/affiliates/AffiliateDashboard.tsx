import { useState } from "react";
import { motion } from "framer-motion";
import { 
  Copy, 
  Check, 
  TrendingUp, 
  Users, 
  DollarSign, 
  Link2,
  ExternalLink,
  Share2,
  Gift,
  Zap,
  Award,
  Calendar,
  ArrowUpRight
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface ReferralStats {
  totalReferrals: number;
  activeReferrals: number;
  pendingEarnings: number;
  lifetimeEarnings: number;
  conversionRate: number;
  averageOrderValue: number;
}

interface Referral {
  id: string;
  date: string;
  status: 'pending' | 'active' | 'converted' | 'expired';
  plan: string;
  commission: number;
  recurring: boolean;
}

interface Tier {
  name: string;
  minReferrals: number;
  commissionRate: number;
  perks: string[];
  current: boolean;
}

const MOCK_STATS: ReferralStats = {
  totalReferrals: 47,
  activeReferrals: 23,
  pendingEarnings: 458.50,
  lifetimeEarnings: 2847.00,
  conversionRate: 48.9,
  averageOrderValue: 49.00
};

const MOCK_REFERRALS: Referral[] = [
  { id: '1', date: '2024-01-14', status: 'active', plan: 'Pro Monthly', commission: 9.80, recurring: true },
  { id: '2', date: '2024-01-12', status: 'converted', plan: 'Pro Yearly', commission: 47.60, recurring: false },
  { id: '3', date: '2024-01-10', status: 'pending', plan: 'Pro Monthly', commission: 9.80, recurring: true },
  { id: '4', date: '2024-01-08', status: 'active', plan: 'Team Monthly', commission: 19.80, recurring: true },
  { id: '5', date: '2024-01-05', status: 'expired', plan: '-', commission: 0, recurring: false },
];

const TIERS: Tier[] = [
  { 
    name: 'Bronze', 
    minReferrals: 0, 
    commissionRate: 20,
    perks: ['20% commission', 'Monthly payouts', 'Basic dashboard'],
    current: false
  },
  { 
    name: 'Silver', 
    minReferrals: 10, 
    commissionRate: 25,
    perks: ['25% commission', 'Bi-weekly payouts', 'Priority support'],
    current: true
  },
  { 
    name: 'Gold', 
    minReferrals: 25, 
    commissionRate: 30,
    perks: ['30% commission', 'Weekly payouts', 'Custom landing pages', 'Dedicated manager'],
    current: false
  },
  { 
    name: 'Platinum', 
    minReferrals: 50, 
    commissionRate: 35,
    perks: ['35% commission', 'Instant payouts', 'Co-marketing opportunities', 'API access'],
    current: false
  },
];

const STATUS_STYLES: Record<Referral['status'], { bg: string; text: string }> = {
  pending: { bg: 'bg-yellow-500/10', text: 'text-yellow-500' },
  active: { bg: 'bg-green-500/10', text: 'text-green-500' },
  converted: { bg: 'bg-blue-500/10', text: 'text-blue-500' },
  expired: { bg: 'bg-muted', text: 'text-muted-foreground' },
};

export function AffiliateDashboard() {
  const [copied, setCopied] = useState(false);
  const affiliateLink = 'https://visionarydev.app/ref/abc123';
  const affiliateCode = 'VD-ABC123';

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const currentTier = TIERS.find(t => t.current)!;
  const nextTier = TIERS[TIERS.indexOf(currentTier) + 1];
  const progressToNext = nextTier 
    ? ((MOCK_STATS.totalReferrals - currentTier.minReferrals) / (nextTier.minReferrals - currentTier.minReferrals)) * 100
    : 100;

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Gift className="h-6 w-6 text-primary" />
            Affiliate Dashboard
          </h1>
          <p className="text-muted-foreground">
            Earn {currentTier.commissionRate}% recurring commission on every referral
          </p>
        </div>
        <Badge variant="outline" className="gap-1 px-3 py-1.5">
          <Award className="h-4 w-4 text-yellow-500" />
          {currentTier.name} Partner
        </Badge>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <Users className="h-5 w-5 text-blue-500" />
                <Badge variant="secondary" className="text-xs">Total</Badge>
              </div>
              <div className="mt-2">
                <p className="text-2xl font-bold">{MOCK_STATS.totalReferrals}</p>
                <p className="text-xs text-muted-foreground">Total Referrals</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <Zap className="h-5 w-5 text-green-500" />
                <Badge variant="secondary" className="text-xs gap-1">
                  <ArrowUpRight className="h-3 w-3" />
                  12%
                </Badge>
              </div>
              <div className="mt-2">
                <p className="text-2xl font-bold">{MOCK_STATS.activeReferrals}</p>
                <p className="text-xs text-muted-foreground">Active Subscriptions</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <DollarSign className="h-5 w-5 text-yellow-500" />
                <Badge variant="secondary" className="text-xs">Pending</Badge>
              </div>
              <div className="mt-2">
                <p className="text-2xl font-bold">${MOCK_STATS.pendingEarnings.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">Pending Earnings</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <TrendingUp className="h-5 w-5 text-primary" />
                <Badge className="text-xs">Lifetime</Badge>
              </div>
              <div className="mt-2">
                <p className="text-2xl font-bold">${MOCK_STATS.lifetimeEarnings.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">Total Earned</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Referral Link */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Link2 className="h-5 w-5" />
            Your Referral Link
          </CardTitle>
          <CardDescription>
            Share this link to earn commission on signups. 90-day cookie duration.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Input 
                value={affiliateLink} 
                readOnly 
                className="pr-20 font-mono text-sm"
              />
              <Button
                size="sm"
                variant="ghost"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7"
                onClick={() => handleCopy(affiliateLink)}
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <Button variant="outline" className="gap-2">
              <Share2 className="h-4 w-4" />
              Share
            </Button>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Promo Code:</span>
              <code className="bg-muted px-2 py-1 rounded font-mono">{affiliateCode}</code>
              <Button 
                size="icon" 
                variant="ghost" 
                className="h-6 w-6"
                onClick={() => handleCopy(affiliateCode)}
              >
                <Copy className="h-3 w-3" />
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Conversion Rate:</span>
              <span className="font-medium text-green-500">{MOCK_STATS.conversionRate}%</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Tier Progress */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Award className="h-5 w-5" />
              Partner Tier
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant="outline">{currentTier.name}</Badge>
                <span className="text-sm text-muted-foreground">→</span>
                {nextTier && <Badge>{nextTier.name}</Badge>}
              </div>
              <span className="text-sm font-medium">{currentTier.commissionRate}%</span>
            </div>

            {nextTier && (
              <>
                <Progress value={progressToNext} className="h-2" />
                <p className="text-xs text-muted-foreground">
                  {nextTier.minReferrals - MOCK_STATS.totalReferrals} more referrals to unlock {nextTier.name}
                </p>
              </>
            )}

            <div className="space-y-2 pt-2 border-t">
              <p className="text-xs font-medium">Your perks:</p>
              {currentTier.perks.map((perk, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <Check className="h-3 w-3 text-green-500" />
                  {perk}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Referrals */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Recent Referrals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="all">
              <TabsList className="mb-4">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="active">Active</TabsTrigger>
                <TabsTrigger value="pending">Pending</TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="m-0">
                <div className="space-y-2">
                  {MOCK_REFERRALS.map(referral => (
                    <div 
                      key={referral.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <Badge 
                          variant="secondary"
                          className={`${STATUS_STYLES[referral.status].bg} ${STATUS_STYLES[referral.status].text}`}
                        >
                          {referral.status}
                        </Badge>
                        <div>
                          <p className="text-sm font-medium">{referral.plan}</p>
                          <p className="text-xs text-muted-foreground">{referral.date}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">
                          ${referral.commission.toFixed(2)}
                          {referral.recurring && <span className="text-muted-foreground">/mo</span>}
                        </p>
                        {referral.recurring && (
                          <p className="text-xs text-green-500">Recurring</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="active" className="m-0">
                <div className="space-y-2">
                  {MOCK_REFERRALS.filter(r => r.status === 'active').map(referral => (
                    <div 
                      key={referral.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <Badge 
                          variant="secondary"
                          className={`${STATUS_STYLES[referral.status].bg} ${STATUS_STYLES[referral.status].text}`}
                        >
                          {referral.status}
                        </Badge>
                        <div>
                          <p className="text-sm font-medium">{referral.plan}</p>
                          <p className="text-xs text-muted-foreground">{referral.date}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">
                          ${referral.commission.toFixed(2)}/mo
                        </p>
                        <p className="text-xs text-green-500">Recurring</p>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="pending" className="m-0">
                <div className="space-y-2">
                  {MOCK_REFERRALS.filter(r => r.status === 'pending').map(referral => (
                    <div 
                      key={referral.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <Badge 
                          variant="secondary"
                          className={`${STATUS_STYLES[referral.status].bg} ${STATUS_STYLES[referral.status].text}`}
                        >
                          {referral.status}
                        </Badge>
                        <div>
                          <p className="text-sm font-medium">{referral.plan}</p>
                          <p className="text-xs text-muted-foreground">{referral.date}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">
                          ${referral.commission.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* Promotional Materials */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Promotional Materials</CardTitle>
          <CardDescription>
            Use these assets to promote VisionaryDev and increase your conversions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { name: 'Banner 728x90', type: 'Image' },
              { name: 'Square 300x300', type: 'Image' },
              { name: 'Email Template', type: 'HTML' },
              { name: 'Social Media Kit', type: 'ZIP' },
            ].map((asset, i) => (
              <motion.div
                key={asset.name}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                  <CardContent className="p-4 text-center">
                    <div className="h-16 bg-muted rounded-lg mb-3 flex items-center justify-center">
                      <ExternalLink className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <p className="text-sm font-medium">{asset.name}</p>
                    <p className="text-xs text-muted-foreground">{asset.type}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
