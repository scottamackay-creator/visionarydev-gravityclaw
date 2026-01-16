import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreditDisplay } from "@/components/credits/CreditDisplay";
import { CreditHistory } from "@/components/credits/CreditHistory";
import { CreditTopUp } from "@/components/credits/CreditTopUp";
import { UserAnalyticsDashboard } from "@/components/dashboard/UserAnalyticsDashboard";
import { SubscriptionBadge } from "@/components/ui/subscription-badge";
import { Footer } from "@/components/Footer";
import { WhiteLabelSettings } from "@/components/whitelabel/WhiteLabelSettings";
import { ReferralPanel } from "@/components/referrals/ReferralPanel";
import { ActiveSessionsPanel } from "@/components/account/ActiveSessionsPanel";
import { TesterDashboard } from "@/components/roles/TesterDashboard";
import { ModeratorDashboard } from "@/components/roles/ModeratorDashboard";
import { RoleBadge } from "@/components/roles/RoleBadge";
import { useRoleProgression } from "@/hooks/useRoleProgression";
import { ChangeEmailModal } from "@/components/modals/ChangeEmailModal";
import { ChangePasswordModal } from "@/components/modals/ChangePasswordModal";
import { DeleteAccountModal } from "@/components/modals/DeleteAccountModal";
import { CancelSubscriptionModal } from "@/components/modals/CancelSubscriptionModal";
import {
  ArrowLeft,
  User,
  CreditCard,
  History,
  Settings,
  Crown,
  BarChart3,
  Palette,
  Gift,
  Shield,
  Bug,
} from "lucide-react";

const Account = () => {
  const { user, profile, subscriptionTier, isLifetime } = useAuth();
  const [searchParams] = useSearchParams();
  const defaultTab = searchParams.get('tab') || 'analytics';
  const { isModerator, isTester, moderatorTier } = useRoleProgression();
  
  // Modal states
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [cancelSubModalOpen, setCancelSubModalOpen] = useState(false);

  // Get tier level as number for RoleBadge
  const tierLevel = moderatorTier?.level ?? 1;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">V</span>
            </div>
            <span className="font-bold text-lg text-foreground hidden sm:inline">VisionaryDev.Pro</span>
          </Link>
          
          <Button variant="ghost" asChild className="shrink-0">
            <Link to="/dashboard" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back to Dashboard</span>
              <span className="sm:hidden">Back</span>
            </Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Profile Header */}
          <div className="flex items-center gap-4 mb-8">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <User className="w-8 h-8 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                {profile?.display_name || user?.email}
              </h1>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
                <SubscriptionBadge tier={subscriptionTier} isLifetime={isLifetime} />
                {isModerator && <RoleBadge role="moderator" tierLevel={tierLevel} size="sm" />}
                {isTester && <RoleBadge role="tester" size="sm" />}
                <span className="text-sm text-muted-foreground">{user?.email}</span>
              </div>
            </div>
          </div>

          <Tabs defaultValue={defaultTab} className="space-y-6">
            <TabsList className="flex w-full overflow-x-auto scrollbar-hide">
              <TabsTrigger value="analytics" className="gap-2 shrink-0">
                <BarChart3 className="w-4 h-4" />
                <span className="hidden sm:inline">Analytics</span>
              </TabsTrigger>
              <TabsTrigger value="credits" className="gap-2 shrink-0">
                <CreditCard className="w-4 h-4" />
                <span className="hidden sm:inline">Credits</span>
              </TabsTrigger>
              <TabsTrigger value="referrals" className="gap-2 shrink-0">
                <Gift className="w-4 h-4" />
                <span className="hidden sm:inline">Referrals</span>
              </TabsTrigger>
              <TabsTrigger value="subscription" className="gap-2 shrink-0">
                <Crown className="w-4 h-4" />
                <span className="hidden sm:inline">Plan</span>
              </TabsTrigger>
              <TabsTrigger value="security" className="gap-2 shrink-0">
                <Shield className="w-4 h-4" />
                <span className="hidden sm:inline">Security</span>
              </TabsTrigger>
              {(isModerator || isTester) && (
                <TabsTrigger value="role" className="gap-2 shrink-0">
                  {isModerator ? <Shield className="w-4 h-4 text-purple-500" /> : <Bug className="w-4 h-4 text-cyan-500" />}
                  <span className="hidden sm:inline">{isModerator ? 'Guardian' : 'Pioneer'}</span>
                </TabsTrigger>
              )}
              <TabsTrigger value="history" className="gap-2 shrink-0">
                <History className="w-4 h-4" />
                <span className="hidden sm:inline">History</span>
              </TabsTrigger>
              <TabsTrigger value="settings" className="gap-2 shrink-0">
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline">Settings</span>
              </TabsTrigger>
            </TabsList>

            {/* Analytics Tab */}
            <TabsContent value="analytics">
              <UserAnalyticsDashboard />
            </TabsContent>

            {/* Credits Tab */}
            <TabsContent value="credits" className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <CreditDisplay showClaimButton />
                <CreditTopUp />
              </div>
            </TabsContent>

            {/* Referrals Tab */}
            <TabsContent value="referrals">
              <ReferralPanel />
            </TabsContent>

            {/* Subscription Tab */}
            <TabsContent value="subscription" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Current Plan</CardTitle>
                  <CardDescription>Manage your subscription</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-muted">
                    <div>
                      <p className="font-semibold text-lg capitalize">{subscriptionTier} Plan</p>
                      <p className="text-sm text-muted-foreground">
                        {isLifetime ? 'Lifetime access' : 'Monthly subscription'}
                      </p>
                    </div>
                    <SubscriptionBadge tier={subscriptionTier} isLifetime={isLifetime} size="lg" />
                  </div>
                  
                  {subscriptionTier === 'free' && (
                    <Button asChild className="w-full">
                      <Link to="/pricing">Upgrade Your Plan</Link>
                    </Button>
                  )}
                  
                  {subscriptionTier !== 'free' && !isLifetime && (
                    <div className="flex gap-2">
                      <Button variant="outline" asChild className="flex-1">
                        <Link to="/pricing">Change Plan</Link>
                      </Button>
                      <Button 
                        variant="ghost" 
                        className="text-destructive"
                        onClick={() => setCancelSubModalOpen(true)}
                      >
                        Cancel Subscription
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Tab */}
            <TabsContent value="security">
              <ActiveSessionsPanel />
            </TabsContent>

            {/* Role Tab - Moderator or Tester Dashboard */}
            {(isModerator || isTester) && (
              <TabsContent value="role">
                {isModerator ? <ModeratorDashboard /> : <TesterDashboard />}
              </TabsContent>
            )}

            {/* History Tab */}
            <TabsContent value="history">
              <CreditHistory />
            </TabsContent>

            {/* Settings Tab */}
            <TabsContent value="settings" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Account Settings</CardTitle>
                  <CardDescription>Manage your account preferences</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-lg border">
                    <div>
                      <p className="font-medium">Email</p>
                      <p className="text-sm text-muted-foreground">{user?.email}</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setEmailModalOpen(true)}>
                      Change
                    </Button>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 rounded-lg border">
                    <div>
                      <p className="font-medium">Password</p>
                      <p className="text-sm text-muted-foreground">••••••••</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setPasswordModalOpen(true)}>
                      Change
                    </Button>
                  </div>
                  
                  <div className="pt-4 border-t">
                    <Button 
                      variant="destructive" 
                      className="w-full"
                      onClick={() => setDeleteModalOpen(true)}
                    >
                      Delete Account
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* White-Label Settings for Enterprise Users */}
              {subscriptionTier === 'enterprise' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Palette className="w-5 h-5" />
                      White-Label Configuration
                    </CardTitle>
                    <CardDescription>
                      Customize branding for your organization
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <WhiteLabelSettings />
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
      
      <Footer />

      {/* Modals */}
      <ChangeEmailModal open={emailModalOpen} onOpenChange={setEmailModalOpen} />
      <ChangePasswordModal open={passwordModalOpen} onOpenChange={setPasswordModalOpen} />
      <DeleteAccountModal 
        open={deleteModalOpen} 
        onOpenChange={setDeleteModalOpen} 
        userEmail={user?.email}
      />
      <CancelSubscriptionModal 
        open={cancelSubModalOpen} 
        onOpenChange={setCancelSubModalOpen}
        subscriptionTier={subscriptionTier}
      />
    </div>
  );
};

export default Account;
