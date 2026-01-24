#!/bin/bash

# VisionaryDev - Vercel Migration Script
# Run this script to deploy to Vercel

set -e

echo "🚀 VisionaryDev Vercel Migration"
echo "================================"

# Check prerequisites
command -v node >/dev/null 2>&1 || { echo "❌ Node.js is required but not installed."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "❌ npm is required but not installed."; exit 1; }

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "📦 Installing Vercel CLI..."
    npm install -g vercel
fi

echo ""
echo "📋 Pre-flight Checklist:"
echo "  1. Ensure you have a Vercel account"
echo "  2. Ensure you have a new Supabase project created"
echo "  3. Have your environment variables ready"
echo ""
read -p "Press Enter to continue or Ctrl+C to abort..."

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install

# Create vercel.json if it doesn't exist
if [ ! -f "vercel.json" ]; then
    echo ""
    echo "📝 Creating vercel.json..."
    cat > vercel.json << 'EOF'
{
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "SAMEORIGIN" },
        { "key": "X-XSS-Protection", "value": "1; mode=block" }
      ]
    }
  ]
}
EOF
fi

# Build the project
echo ""
echo "🔨 Building project..."
npm run build

# Check build success
if [ ! -d "dist" ]; then
    echo "❌ Build failed - dist folder not found"
    exit 1
fi

echo ""
echo "✅ Build successful!"
echo ""
echo "📤 Deploying to Vercel..."
echo ""
echo "⚠️  You will need to set these environment variables in Vercel:"
echo "   - VITE_SUPABASE_URL"
echo "   - VITE_SUPABASE_PUBLISHABLE_KEY"
echo "   - VITE_SUPABASE_PROJECT_ID"
echo ""

# Deploy to Vercel
vercel deploy --prod

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📋 Next Steps:"
echo "   1. Set up environment variables in Vercel dashboard"
echo "   2. Configure custom domain if needed"
echo "   3. Deploy Supabase edge functions to your new project"
echo "   4. Run database migrations on new Supabase project"
echo ""
