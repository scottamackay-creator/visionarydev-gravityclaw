import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Shield, 
  ShieldCheck, 
  Scan, 
  Settings, 
  Activity,
  Wrench,
  Award,
  TrendingUp,
  AlertTriangle,
  Clock,
  Code,
  ExternalLink,
  Bug,
  ArrowLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { useAlexanderProtection } from '@/hooks/useAlexanderProtection';
import { ShieldStrengthMeter } from '@/components/protection/ShieldStrengthMeter';
import { ThreatTimeline } from '@/components/protection/ThreatTimeline';
import { ProtectionBadge } from '@/components/protection/ProtectionBadge';
import { HealingLog } from '@/components/protection/HealingLog';
import { TierComparison } from '@/components/protection/TierComparison';
import { ErrorMonitor } from '@/components/protection/ErrorMonitor';
import { cn } from '@/lib/utils';

export default function ProtectionDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const {
    isLoading,
    isScanning,
    status,
    events,
    healingActions,
    isProtected,
    currentTier,
    healthScore,
    activateProtection,
    runScan,
    executeHealing,
    updateConfig,
    getEmbedCode,
  } = useAlexanderProtection();

  const config = status?.subscription?.alexander_configs;
  const badge = status?.subscription?.protection_badges;

  // Not protected - show activation screen
  if (!isProtected) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <Shield className="w-20 h-20 mx-auto mb-6 text-primary" />
          <h1 className="text-4xl font-bold mb-4">Alexander Protection Suite</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Self-healing security and health monitoring for your applications.
            Keep your site at peak safety with AI-powered protection.
          </p>
        </motion.div>

        <TierComparison
          currentTier={null}
          onSelectTier={activateProtection}
          isLoading={isLoading}
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      {/* Back Navigation */}
      <div className="mb-6">
        <Link 
          to="/agents" 
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to AI Team
        </Link>
      </div>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <ShieldCheck className="w-10 h-10 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Protection Dashboard</h1>
            <p className="text-muted-foreground">
              {currentTier && (
                <Badge variant="outline" className="mr-2">
                  {currentTier.toUpperCase()}
                </Badge>
              )}
              Active protection for your application
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={runScan}
            disabled={isScanning}
            className="gap-2"
          >
            <Scan className={cn('w-4 h-4', isScanning && 'animate-spin')} />
            {isScanning ? 'Scanning...' : 'Run Scan'}
          </Button>
          <Button
            onClick={() => executeHealing()}
            disabled={isLoading}
            className="gap-2"
          >
            <Wrench className="w-4 h-4" />
            Auto-Heal
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-6 mb-8">
          <TabsTrigger value="overview" className="gap-2">
            <Activity className="w-4 h-4" />
            <span className="hidden sm:inline">Overview</span>
          </TabsTrigger>
          <TabsTrigger value="events" className="gap-2">
            <Clock className="w-4 h-4" />
            <span className="hidden sm:inline">Events</span>
          </TabsTrigger>
          <TabsTrigger value="errors" className="gap-2">
            <Bug className="w-4 h-4" />
            <span className="hidden sm:inline">Errors</span>
          </TabsTrigger>
          <TabsTrigger value="healing" className="gap-2">
            <Wrench className="w-4 h-4" />
            <span className="hidden sm:inline">Healing</span>
          </TabsTrigger>
          <TabsTrigger value="badge" className="gap-2">
            <Award className="w-4 h-4" />
            <span className="hidden sm:inline">Badge</span>
          </TabsTrigger>
          <TabsTrigger value="settings" className="gap-2">
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Settings</span>
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid md:grid-cols-3 gap-6">
            {/* Health Score Card */}
            <Card className="md:col-span-1">
              <CardHeader>
                <CardTitle className="text-lg">Shield Strength</CardTitle>
                <CardDescription>Overall protection score</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center">
                <ShieldStrengthMeter score={healthScore || 0} size="lg" />
              </CardContent>
            </Card>

            {/* Stats Grid */}
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Protection Stats</CardTitle>
                <CardDescription>Last 7 days activity</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 rounded-lg bg-green-500/10">
                    <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-green-400" />
                    <div className="text-2xl font-bold">{status?.stats?.threatsLast7Days || 0}</div>
                    <div className="text-xs text-muted-foreground">Threats Blocked</div>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-blue-500/10">
                    <Wrench className="w-8 h-8 mx-auto mb-2 text-blue-400" />
                    <div className="text-2xl font-bold">{status?.stats?.healingsLast7Days || 0}</div>
                    <div className="text-xs text-muted-foreground">Auto-Healings</div>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-amber-500/10">
                    <Scan className="w-8 h-8 mx-auto mb-2 text-amber-400" />
                    <div className="text-2xl font-bold">
                      {status?.subscription?.last_scan_at ? 
                        Math.floor((Date.now() - new Date(status.subscription.last_scan_at).getTime()) / (1000 * 60 * 60)) + 'h' : 
                        'N/A'
                      }
                    </div>
                    <div className="text-xs text-muted-foreground">Since Last Scan</div>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-purple-500/10">
                    <TrendingUp className="w-8 h-8 mx-auto mb-2 text-purple-400" />
                    <div className="text-2xl font-bold">
                      {status?.healthScore?.security_score || 0}%
                    </div>
                    <div className="text-xs text-muted-foreground">Security Score</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Events */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Activity</CardTitle>
              <CardDescription>Latest protection events</CardDescription>
            </CardHeader>
            <CardContent>
              <ThreatTimeline events={events.slice(0, 5)} maxHeight="300px" />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Events Tab */}
        <TabsContent value="events">
          <Card>
            <CardHeader>
              <CardTitle>Protection Timeline</CardTitle>
              <CardDescription>Complete history of threats, scans, and healing actions</CardDescription>
            </CardHeader>
            <CardContent>
              <ThreatTimeline events={events} maxHeight="600px" />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Errors Tab */}
        <TabsContent value="errors">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bug className="w-5 h-5" />
                Error Monitoring
              </CardTitle>
              <CardDescription>
                Track, analyze, and resolve errors across your protection system
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ErrorMonitor subscriptionId={status.subscription.id} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Healing Tab */}
        <TabsContent value="healing">
          <Card>
            <CardHeader>
              <CardTitle>Healing Actions</CardTitle>
              <CardDescription>
                Curated self-healing actions for your protection tier
              </CardDescription>
            </CardHeader>
            <CardContent>
              <HealingLog
                actions={healingActions}
                onExecute={executeHealing}
                onExecuteAll={() => executeHealing()}
                isExecuting={isLoading}
                currentTier={currentTier || 'shield'}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Badge Tab */}
        <TabsContent value="badge">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Your Protection Badge</CardTitle>
                <CardDescription>Display your protection status on your site</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-6">
                {badge && (
                  <ProtectionBadge
                    type={badge.badge_type as any}
                    size="lg"
                    score={healthScore || undefined}
                    showScore
                  />
                )}
                
                <div className="text-center">
                  <p className="text-sm text-muted-foreground mb-2">
                    {badge?.views_count || 0} views • {badge?.verifications_count || 0} verifications
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code className="w-5 h-5" />
                  Embed Code
                </CardTitle>
                <CardDescription>Add this to your website to display your badge</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  readOnly
                  value={getEmbedCode()}
                  className="font-mono text-xs h-32"
                />
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => {
                    navigator.clipboard.writeText(getEmbedCode());
                  }}
                >
                  <ExternalLink className="w-4 h-4" />
                  Copy Embed Code
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Protection Settings</CardTitle>
                <CardDescription>Configure your protection preferences</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Auto-Healing</Label>
                    <p className="text-sm text-muted-foreground">
                      Automatically fix detected issues
                    </p>
                  </div>
                  <Switch
                    checked={config?.auto_heal_enabled || false}
                    onCheckedChange={(checked) => updateConfig({ auto_heal_enabled: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Email Alerts</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive email notifications
                    </p>
                  </div>
                  <Switch
                    checked={config?.alert_email || false}
                    onCheckedChange={(checked) => updateConfig({ alert_email: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Dashboard Alerts</Label>
                    <p className="text-sm text-muted-foreground">
                      Show alerts in dashboard
                    </p>
                  </div>
                  <Switch
                    checked={config?.alert_dashboard || false}
                    onCheckedChange={(checked) => updateConfig({ alert_dashboard: checked })}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Upgrade Protection</CardTitle>
                <CardDescription>Get more features with a higher tier</CardDescription>
              </CardHeader>
              <CardContent>
                <TierComparison
                  currentTier={currentTier}
                  onSelectTier={activateProtection}
                  isLoading={isLoading}
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
