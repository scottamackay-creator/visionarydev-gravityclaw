import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  DollarSign, TrendingUp, Store, BarChart3, 
  ArrowLeft, Lightbulb, Target, CreditCard,
  Package, ShoppingCart, PieChart, Wallet
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function RevenueLab() {
  const [activeTab, setActiveTab] = useState('pricing');

  const strategies = [
    { name: "Freemium", description: "Free tier with premium upgrades", icon: Package },
    { name: "Subscription", description: "Recurring monthly/yearly billing", icon: CreditCard },
    { name: "One-time", description: "Single purchase products", icon: ShoppingCart },
    { name: "Usage-based", description: "Pay as you go pricing", icon: PieChart },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link 
                to="/agents" 
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to AI Team
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-4 mt-4">
            <motion.div
              initial={{ rotate: -10, scale: 0.9 }}
              animate={{ rotate: 0, scale: 1 }}
              className="p-3 rounded-xl bg-gradient-to-br from-yellow-400 via-amber-500 to-orange-500 shadow-lg"
            >
              <DollarSign className="h-6 w-6 text-white" />
            </motion.div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 bg-clip-text text-transparent">
                Sterling Revenue Lab
              </h1>
              <p className="text-sm text-muted-foreground">
                Revenue Strategist • Pricing • Checkout • Analytics
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full max-w-2xl grid-cols-4 mx-auto">
            <TabsTrigger value="pricing" className="flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4" />
              Pricing
            </TabsTrigger>
            <TabsTrigger value="store" className="flex items-center gap-1.5">
              <Store className="h-4 w-4" />
              Store
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-1.5">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="insights" className="flex items-center gap-1.5">
              <Lightbulb className="h-4 w-4" />
              Insights
            </TabsTrigger>
          </TabsList>

          {/* Pricing Strategy Tab */}
          <TabsContent value="pricing">
            <div className="max-w-4xl mx-auto space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-yellow-500" />
                    Pricing Strategy
                    <Badge variant="outline" className="ml-2">Coming Soon</Badge>
                  </CardTitle>
                  <CardDescription>
                    Optimize your pricing with AI-powered market analysis
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {strategies.map((strategy) => (
                      <div 
                        key={strategy.name}
                        className="p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <div className="p-2 rounded-lg bg-yellow-500/10">
                            <strategy.icon className="h-5 w-5 text-yellow-500" />
                          </div>
                          <h3 className="font-medium">{strategy.name}</h3>
                        </div>
                        <p className="text-sm text-muted-foreground">{strategy.description}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 p-4 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <p className="text-sm text-muted-foreground">
                      <strong className="text-amber-500">Sterling says:</strong> "Great pricing isn't about being cheap—it's about communicating value. I'll help you find the sweet spot where customers feel they're getting a deal and you're making sustainable revenue."
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Store Setup Tab */}
          <TabsContent value="store">
            <div className="max-w-4xl mx-auto">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Store className="h-5 w-5 text-yellow-500" />
                    Store & Checkout
                    <Badge variant="outline" className="ml-2">Coming Soon</Badge>
                  </CardTitle>
                  <CardDescription>
                    Build high-converting checkout experiences
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="text-center p-6 rounded-lg bg-muted/30">
                      <ShoppingCart className="h-8 w-8 mx-auto mb-3 text-yellow-500" />
                      <h4 className="font-medium mb-1">Cart Optimization</h4>
                      <p className="text-xs text-muted-foreground">Reduce abandonment</p>
                    </div>
                    <div className="text-center p-6 rounded-lg bg-muted/30">
                      <CreditCard className="h-8 w-8 mx-auto mb-3 text-yellow-500" />
                      <h4 className="font-medium mb-1">Payment Flow</h4>
                      <p className="text-xs text-muted-foreground">Streamlined checkout</p>
                    </div>
                    <div className="text-center p-6 rounded-lg bg-muted/30">
                      <Wallet className="h-8 w-8 mx-auto mb-3 text-yellow-500" />
                      <h4 className="font-medium mb-1">Multi-Currency</h4>
                      <p className="text-xs text-muted-foreground">Global payments</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics">
            <div className="max-w-4xl mx-auto">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-yellow-500" />
                    Revenue Analytics
                    <Badge variant="outline" className="ml-2">Coming Soon</Badge>
                  </CardTitle>
                  <CardDescription>
                    Track and optimize your revenue metrics
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64 flex items-center justify-center border rounded-lg bg-muted/20">
                    <div className="text-center">
                      <BarChart3 className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                      <p className="text-muted-foreground">Revenue analytics dashboard coming soon</p>
                      <p className="text-sm text-muted-foreground/70 mt-1">Track MRR, churn, LTV, and more</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Market Insights Tab */}
          <TabsContent value="insights">
            <div className="max-w-4xl mx-auto">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lightbulb className="h-5 w-5 text-yellow-500" />
                    Market Insights
                    <Badge variant="outline" className="ml-2">Coming Soon</Badge>
                  </CardTitle>
                  <CardDescription>
                    AI-powered market research and competitive analysis
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg border bg-muted/30">
                      <Target className="h-6 w-6 mb-3 text-yellow-500" />
                      <h4 className="font-medium mb-1">Competitor Pricing</h4>
                      <p className="text-sm text-muted-foreground">Analyze how competitors price similar products</p>
                    </div>
                    <div className="p-4 rounded-lg border bg-muted/30">
                      <TrendingUp className="h-6 w-6 mb-3 text-yellow-500" />
                      <h4 className="font-medium mb-1">Market Trends</h4>
                      <p className="text-sm text-muted-foreground">Stay ahead of pricing trends in your industry</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Back to Agents CTA */}
        <div className="max-w-4xl mx-auto mt-8 text-center">
          <Link to="/agents">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to AI Team
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
