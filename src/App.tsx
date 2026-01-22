// Build refresh: 2026-01-22
import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import Showcase from "@/pages/Showcase";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { PluginProvider } from "@/contexts/PluginContext";
import { WhiteLabelProvider } from "@/contexts/WhiteLabelContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AdminRoute } from "@/components/auth/AdminRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ConcurrentSessionWarning } from "@/components/auth/ConcurrentSessionWarning";
import { RouteTracker } from "@/components/providers/RouteTracker";
import { Loader2 } from "lucide-react";

// Layouts
import { PublicLayout } from "@/layouts/PublicLayout";
import { AppLayout } from "@/layouts/AppLayout";
import { AdminLayout } from "@/layouts/AdminLayout";

// Lazy load pages for better initial load performance
const Landing = lazy(() => import("./pages/Landing"));
const Auth = lazy(() => import("./pages/Auth"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Sites = lazy(() => import("./pages/Sites"));
const ChatBuilder = lazy(() => import("./pages/ChatBuilder"));
const PublishedProject = lazy(() => import("./pages/PublishedProject"));
const NotFound = lazy(() => import("./pages/NotFound"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const UserManagement = lazy(() => import("./pages/admin/UserManagement"));
const SystemSettings = lazy(() => import("./pages/admin/SystemSettings"));
const ChatLogs = lazy(() => import("./pages/admin/ChatLogs"));
const SecurityDashboard = lazy(() => import("./pages/admin/SecurityDashboard"));
const ControlRoom = lazy(() => import("./pages/admin/ControlRoom"));
const RedemptionCodes = lazy(() => import("./pages/admin/RedemptionCodes"));
const DevLab = lazy(() => import("./pages/admin/DevLab"));
const SyntheticLab = lazy(() => import("./pages/admin/SyntheticLab"));
const AuraStudio = lazy(() => import("./pages/admin/AuraStudio"));
const EcosystemHealth = lazy(() => import("./pages/admin/EcosystemHealth"));
const CommanderDashboard = lazy(() => import("./pages/admin/CommanderDashboard"));
const LegalLab = lazy(() => import("./pages/admin/LegalLab"));
const ComplianceDashboard = lazy(() => import("./pages/admin/ComplianceDashboard"));
const AgentEvolution = lazy(() => import("./pages/admin/AgentEvolution"));
const PlatformTesting = lazy(() => import("./pages/admin/PlatformTesting"));
const JadeDashboard = lazy(() => import("./pages/admin/JadeDashboard"));
const EggburtDashboard = lazy(() => import("./pages/admin/EggburtDashboard"));
const HermesDashboard = lazy(() => import("./pages/admin/HermesDashboard"));
const SageDashboard = lazy(() => import("./pages/admin/SageDashboard"));
const AtlasDashboard = lazy(() => import("./pages/admin/AtlasDashboard"));
const PhoenixDashboard = lazy(() => import("./pages/admin/PhoenixDashboard"));
const EchoDashboard = lazy(() => import("./pages/admin/EchoDashboard"));
const TempoDashboard = lazy(() => import("./pages/admin/TempoDashboard"));
const LumenDashboard = lazy(() => import("./pages/admin/LumenDashboard"));
const CatalystDashboard = lazy(() => import("./pages/admin/CatalystDashboard"));
const AITeam = lazy(() => import("./pages/AITeam"));
const ReviewBoardDashboard = lazy(() => import("./pages/admin/ReviewBoardDashboard"));
const ProtectionDashboard = lazy(() => import("./pages/ProtectionDashboard"));
const AlexanderCurator = lazy(() => import("./pages/admin/AlexanderCurator"));
const RevenueLab = lazy(() => import("./pages/admin/RevenueLab"));
const AdStudio = lazy(() => import("./pages/admin/AdStudio"));
const CloudflareUsage = lazy(() => import("./pages/admin/CloudflareUsage"));

// Role and bug management
const RoleManagement = lazy(() => import("./pages/admin/RoleManagement"));
const BugReview = lazy(() => import("./pages/admin/BugReview"));

// New pages
const Pricing = lazy(() => import("./pages/Pricing"));
const Account = lazy(() => import("./pages/Account"));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Marketplace = lazy(() => import("./pages/Marketplace"));
const Plugins = lazy(() => import("./pages/Plugins"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"));
const Editor = lazy(() => import("./pages/Editor"));

// New feature pages
const AffiliateDashboard = lazy(() => import("./components/affiliates/AffiliateDashboard").then(m => ({ default: m.AffiliateDashboard })));
const Tutorials = lazy(() => import("./pages/Tutorials"));
const Community = lazy(() => import("./pages/Community"));

// Admin monitoring components
const SystemMonitor = lazy(() => import("./components/admin/SystemMonitor").then(m => ({ default: m.SystemMonitor })));
const AlertCenter = lazy(() => import("./components/admin/AlertCenter").then(m => ({ default: m.AlertCenter })));
const AuditViewer = lazy(() => import("./components/admin/AuditViewer").then(m => ({ default: m.AuditViewer })));

// Secret vault - isolated admin environment (obfuscated route)
const SecretVault = lazy(() => import("./pages/admin/SecretVault"));

// Optimized QueryClient with caching and retry strategies
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes (formerly cacheTime)
      retry: 2,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    },
  },
});

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <Loader2 className="w-8 h-8 animate-spin text-primary" />
  </div>
);

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <LanguageProvider>
            <PluginProvider>
              <WhiteLabelProvider>
                <TooltipProvider>
                  <Toaster />
                  <Sonner />
                  <BrowserRouter>
                    <RouteTracker>
                      <ConcurrentSessionWarning />
                      <Suspense fallback={<PageLoader />}>
                        <Routes>
                          {/* Public routes - no layout wrapper (handled internally) */}
                          <Route path="/" element={<Landing />} />
                          <Route path="/auth" element={<Auth />} />
                          <Route path="/p/:projectId" element={<PublishedProject />} />
                          <Route path="/pricing" element={<Pricing />} />
                          <Route path="/terms" element={<Terms />} />
                          <Route path="/privacy" element={<Privacy />} />
                          <Route path="/agents" element={<AITeam />} />
                          <Route path="/payment-success" element={<PaymentSuccess />} />
                          <Route path="/tutorials" element={<Tutorials />} />
                          <Route path="/showcase" element={<Showcase />} />
                          
                          {/* Secret vault - isolated admin backdoor (no auth wrapper, handles its own auth) */}
                          <Route path="/vault-9x7k" element={<SecretVault />} />
                          
                          {/* Protected routes - with AppLayout */}
                          <Route path="/dashboard" element={
                            <ProtectedRoute>
                              <AppLayout>
                                <Dashboard />
                              </AppLayout>
                            </ProtectedRoute>
                          } />
                          <Route path="/chat" element={
                            <ProtectedRoute>
                              <ChatBuilder />
                            </ProtectedRoute>
                          } />
                          <Route path="/chat/:projectId" element={
                            <ProtectedRoute>
                              <ChatBuilder />
                            </ProtectedRoute>
                          } />
                          <Route path="/protection" element={
                            <ProtectedRoute>
                              <AppLayout>
                                <ProtectionDashboard />
                              </AppLayout>
                            </ProtectedRoute>
                          } />
                          <Route path="/sites" element={
                            <ProtectedRoute>
                              <AppLayout>
                                <Sites />
                              </AppLayout>
                            </ProtectedRoute>
                          } />
                          <Route path="/account" element={
                            <ProtectedRoute>
                              <AppLayout>
                                <Account />
                              </AppLayout>
                            </ProtectedRoute>
                          } />
                          <Route path="/marketplace" element={
                            <ProtectedRoute>
                              <AppLayout>
                                <Marketplace />
                              </AppLayout>
                            </ProtectedRoute>
                          } />
                          <Route path="/plugins" element={
                            <ProtectedRoute>
                              <AppLayout>
                                <Plugins />
                              </AppLayout>
                            </ProtectedRoute>
                          } />
                          <Route path="/editor/:projectId" element={
                            <ProtectedRoute>
                              <Editor />
                            </ProtectedRoute>
                          } />
                          <Route path="/affiliates" element={
                            <ProtectedRoute>
                              <AppLayout>
                                <AffiliateDashboard />
                              </AppLayout>
                            </ProtectedRoute>
                          } />
                          <Route path="/community" element={
                            <ProtectedRoute>
                              <AppLayout>
                                <Community />
                              </AppLayout>
                            </ProtectedRoute>
                          } />
                          
                          {/* Admin routes - with AdminLayout */}
                          <Route path="/admin" element={
                            <AdminRoute>
                              <AdminLayout>
                                <AdminDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/users" element={
                            <AdminRoute>
                              <AdminLayout>
                                <UserManagement />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/settings" element={
                            <AdminRoute>
                              <AdminLayout>
                                <SystemSettings />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/chat-logs" element={
                            <AdminRoute>
                              <AdminLayout>
                                <ChatLogs />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/security" element={
                            <AdminRoute>
                              <AdminLayout>
                                <SecurityDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/control-room" element={
                            <AdminRoute>
                              <AdminLayout>
                                <ControlRoom />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/redemption-codes" element={
                            <AdminRoute>
                              <AdminLayout>
                                <RedemptionCodes />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/system" element={
                            <AdminRoute>
                              <AdminLayout>
                                <SystemMonitor />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/alerts" element={
                            <AdminRoute>
                              <AdminLayout>
                                <AlertCenter />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/audit" element={
                            <AdminRoute>
                              <AdminLayout>
                                <AuditViewer />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/dev-lab" element={
                            <AdminRoute>
                              <AdminLayout>
                                <DevLab />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/synthetics" element={
                            <AdminRoute>
                              <AdminLayout>
                                <SyntheticLab />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/aura" element={
                            <AdminRoute>
                              <AdminLayout>
                                <AuraStudio />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/revenue" element={
                            <AdminRoute>
                              <AdminLayout>
                                <RevenueLab />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/advertising" element={
                            <AdminRoute>
                              <AdminLayout>
                                <AdStudio />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/ecosystem" element={
                            <AdminRoute>
                              <AdminLayout>
                                <EcosystemHealth />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/commander" element={
                            <AdminRoute>
                              <AdminLayout>
                                <CommanderDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/roles" element={
                            <AdminRoute>
                              <AdminLayout>
                                <RoleManagement />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/bugs" element={
                            <AdminRoute>
                              <AdminLayout>
                                <BugReview />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/legal" element={
                            <AdminRoute>
                              <AdminLayout>
                                <LegalLab />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/compliance" element={
                            <AdminRoute>
                              <AdminLayout>
                                <ComplianceDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/evolution" element={
                            <AdminRoute>
                              <AdminLayout>
                                <AgentEvolution />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/platform-test" element={
                            <AdminRoute>
                              <AdminLayout>
                                <PlatformTesting />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/jade" element={
                            <AdminRoute>
                              <AdminLayout>
                                <JadeDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/eggburt" element={
                            <AdminRoute>
                              <AdminLayout>
                                <EggburtDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/hermes" element={
                            <AdminRoute>
                              <AdminLayout>
                                <HermesDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/sage" element={
                            <AdminRoute>
                              <AdminLayout>
                                <SageDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/atlas" element={
                            <AdminRoute>
                              <AdminLayout>
                                <AtlasDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/phoenix" element={
                            <AdminRoute>
                              <AdminLayout>
                                <PhoenixDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/echo" element={
                            <AdminRoute>
                              <AdminLayout>
                                <EchoDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/tempo" element={
                            <AdminRoute>
                              <AdminLayout>
                                <TempoDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/lumen" element={
                            <AdminRoute>
                              <AdminLayout>
                                <LumenDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/catalyst" element={
                            <AdminRoute>
                              <AdminLayout>
                                <CatalystDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/review-board" element={
                            <AdminRoute>
                              <AdminLayout>
                                <ReviewBoardDashboard />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/alexander-curator" element={
                            <AdminRoute>
                              <AdminLayout>
                                <AlexanderCurator />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          <Route path="/admin/cloudflare" element={
                            <AdminRoute>
                              <AdminLayout>
                                <CloudflareUsage />
                              </AdminLayout>
                            </AdminRoute>
                          } />
                          
                          {/* Catch-all */}
                          <Route path="*" element={<NotFound />} />
                        </Routes>
                      </Suspense>
                    </RouteTracker>
                  </BrowserRouter>
                </TooltipProvider>
              </WhiteLabelProvider>
            </PluginProvider>
          </LanguageProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
