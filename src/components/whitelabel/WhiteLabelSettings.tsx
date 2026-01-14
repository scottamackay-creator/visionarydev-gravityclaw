import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Palette, Globe, Users, CreditCard, Image, 
  Check, ExternalLink, Shield, Settings2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useWhiteLabel } from '@/contexts/WhiteLabelContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export function WhiteLabelSettings() {
  const { user, hasEnterpriseAccess } = useAuth();
  const { config, isWhiteLabeled, updateConfig, createConfig, loading } = useWhiteLabel();
  
  const [brandName, setBrandName] = useState(config?.brand_name || '');
  const [logoUrl, setLogoUrl] = useState(config?.logo_url || '');
  const [primaryColor, setPrimaryColor] = useState(config?.primary_color || '#6366f1');
  const [secondaryColor, setSecondaryColor] = useState(config?.secondary_color || '#8b5cf6');
  const [customDomain, setCustomDomain] = useState(config?.custom_domain || '');
  const [hidePoweredBy, setHidePoweredBy] = useState(config?.hide_powered_by || false);
  const [customFooter, setCustomFooter] = useState(config?.custom_footer || '');
  const [supportEmail, setSupportEmail] = useState(config?.custom_support_email || '');
  const [saving, setSaving] = useState(false);
  
  if (!hasEnterpriseAccess) {
    return (
      <div className="text-center py-12">
        <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-xl font-semibold mb-2">Enterprise Feature</h3>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto">
          White-label customization is available on the Enterprise plan. 
          Upgrade to rebrand VisionaryDev as your own product.
        </p>
        <Button>Upgrade to Enterprise</Button>
      </div>
    );
  }
  
  const handleSave = async () => {
    setSaving(true);
    try {
      if (!config) {
        await createConfig(brandName);
      } else {
        await updateConfig({
          brand_name: brandName,
          logo_url: logoUrl || null,
          primary_color: primaryColor,
          secondary_color: secondaryColor,
          custom_domain: customDomain || null,
          hide_powered_by: hidePoweredBy,
          custom_footer: customFooter || null,
          custom_support_email: supportEmail || null,
        });
      }
      toast.success('White-label settings saved!');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">White-Label Settings</h2>
          <p className="text-muted-foreground">
            Customize VisionaryDev with your own branding
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
      
      <Tabs defaultValue="branding" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="branding" className="gap-2">
            <Palette className="h-4 w-4" />
            Branding
          </TabsTrigger>
          <TabsTrigger value="domain" className="gap-2">
            <Globe className="h-4 w-4" />
            Domain
          </TabsTrigger>
          <TabsTrigger value="users" className="gap-2">
            <Users className="h-4 w-4" />
            Users
          </TabsTrigger>
          <TabsTrigger value="billing" className="gap-2">
            <CreditCard className="h-4 w-4" />
            Billing
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="branding" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Brand Identity</CardTitle>
              <CardDescription>
                Customize how your platform appears to users
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="brandName">Brand Name</Label>
                <Input
                  id="brandName"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Your Company Name"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="logoUrl">Logo URL</Label>
                <div className="flex gap-2">
                  <Input
                    id="logoUrl"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://your-domain.com/logo.png"
                  />
                  <Button variant="outline" size="icon">
                    <Image className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="primaryColor">Primary Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="primaryColor"
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-12 h-10 p-1"
                    />
                    <Input
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      placeholder="#6366f1"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="secondaryColor">Secondary Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="secondaryColor"
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="w-12 h-10 p-1"
                    />
                    <Input
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      placeholder="#8b5cf6"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Visibility Settings</CardTitle>
              <CardDescription>
                Control what branding elements are shown
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Hide "Powered by VisionaryDev"</Label>
                  <p className="text-sm text-muted-foreground">
                    Remove the VisionaryDev branding from your platform
                  </p>
                </div>
                <Switch
                  checked={hidePoweredBy}
                  onCheckedChange={setHidePoweredBy}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="customFooter">Custom Footer Text</Label>
                <Input
                  id="customFooter"
                  value={customFooter}
                  onChange={(e) => setCustomFooter(e.target.value)}
                  placeholder="© 2024 Your Company. All rights reserved."
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="supportEmail">Support Email</Label>
                <Input
                  id="supportEmail"
                  type="email"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  placeholder="support@your-domain.com"
                />
              </div>
            </CardContent>
          </Card>
          
          {/* Live Preview */}
          <Card>
            <CardHeader>
              <CardTitle>Live Preview</CardTitle>
              <CardDescription>
                See how your branding will appear
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div 
                className="rounded-lg border p-6"
                style={{ 
                  '--preview-primary': primaryColor,
                  '--preview-secondary': secondaryColor,
                } as React.CSSProperties}
              >
                <div className="flex items-center gap-3 mb-4">
                  {logoUrl ? (
                    <img src={logoUrl} alt={`${brandName || 'Brand'} logo`} className="h-8" />
                  ) : (
                    <div 
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold"
                      style={{ backgroundColor: primaryColor }}
                    >
                      {brandName.charAt(0) || 'V'}
                    </div>
                  )}
                  <span className="font-bold text-lg">{brandName || 'Your Brand'}</span>
                </div>
                
                <div className="flex gap-2">
                  <button 
                    className="px-4 py-2 rounded-md text-white text-sm"
                    style={{ backgroundColor: primaryColor }}
                  >
                    Primary Button
                  </button>
                  <button 
                    className="px-4 py-2 rounded-md text-white text-sm"
                    style={{ backgroundColor: secondaryColor }}
                  >
                    Secondary Button
                  </button>
                </div>
                
                {!hidePoweredBy && (
                  <p className="text-xs text-muted-foreground mt-4">
                    Powered by VisionaryDev
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="domain" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Custom Domain</CardTitle>
              <CardDescription>
                Use your own domain for your white-labeled platform
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customDomain">Domain</Label>
                <div className="flex gap-2">
                  <Input
                    id="customDomain"
                    value={customDomain}
                    onChange={(e) => setCustomDomain(e.target.value)}
                    placeholder="app.your-domain.com"
                  />
                  <Button variant="outline">
                    Verify
                  </Button>
                </div>
              </div>
              
              <div className="bg-muted rounded-lg p-4 space-y-3">
                <h4 className="font-medium">DNS Configuration</h4>
                <p className="text-sm text-muted-foreground">
                  Add the following CNAME record to your DNS settings:
                </p>
                <div className="bg-background rounded p-3 font-mono text-sm">
                  <p>Type: CNAME</p>
                  <p>Name: app (or your subdomain)</p>
                  <p>Value: custom.visionarydev.app</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  {config?.domain_verified ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <div className="h-4 w-4 rounded-full border-2 border-muted-foreground" />
                  )}
                  <span className="text-sm">Domain Verified</span>
                </div>
                
                <div className="flex items-center gap-2">
                  {config?.ssl_enabled ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <div className="h-4 w-4 rounded-full border-2 border-muted-foreground" />
                  )}
                  <span className="text-sm">SSL Enabled</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="users" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>User Management</CardTitle>
              <CardDescription>
                Manage users on your white-labeled platform
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-semibold mb-2">No users yet</h3>
                <p className="text-muted-foreground mb-4">
                  Invite team members to your white-labeled platform
                </p>
                <Button>
                  Invite Users
                </Button>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Usage Limits</CardTitle>
              <CardDescription>
                Current limits for your white-label plan
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted rounded-lg p-4">
                  <p className="text-2xl font-bold">0 / {config?.max_users || 100}</p>
                  <p className="text-sm text-muted-foreground">Users</p>
                </div>
                <div className="bg-muted rounded-lg p-4">
                  <p className="text-2xl font-bold">0 / {config?.max_projects || 500}</p>
                  <p className="text-sm text-muted-foreground">Projects</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="billing" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Stripe Connect</CardTitle>
              <CardDescription>
                Connect your Stripe account to bill your customers directly
              </CardDescription>
            </CardHeader>
            <CardContent>
              {config?.stripe_account_id ? (
                <div className="flex items-center gap-4">
                  <Check className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium">Stripe Connected</p>
                    <p className="text-sm text-muted-foreground">
                      Account: {config.stripe_account_id}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="font-semibold mb-2">Connect Stripe</h3>
                  <p className="text-muted-foreground mb-4">
                    Accept payments from your customers with your own Stripe account
                  </p>
                  <Button className="gap-2">
                    <ExternalLink className="h-4 w-4" />
                    Connect with Stripe
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
