#!/bin/bash

# VisionaryDev - DigitalOcean Migration Script
# Run this script to prepare for DigitalOcean App Platform deployment

set -e

echo "🌊 VisionaryDev DigitalOcean Migration"
echo "======================================"

# Check prerequisites
command -v node >/dev/null 2>&1 || { echo "❌ Node.js is required but not installed."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "❌ npm is required but not installed."; exit 1; }

echo ""
echo "📋 Pre-flight Checklist:"
echo "  1. Ensure you have a DigitalOcean account"
echo "  2. Ensure you have a new Supabase project created"
echo "  3. Have your environment variables ready"
echo ""
read -p "Press Enter to continue or Ctrl+C to abort..."

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install

# Create app spec for DigitalOcean
echo ""
echo "📝 Creating .do/app.yaml..."
mkdir -p .do

cat > .do/app.yaml << 'EOF'
name: visionarydev
region: nyc
static_sites:
  - name: web
    github:
      repo: [YOUR_GITHUB_USERNAME]/[YOUR_REPO_NAME]
      branch: main
      deploy_on_push: true
    source_dir: /
    build_command: npm run build
    output_dir: dist
    catchall_document: index.html
    envs:
      - key: VITE_SUPABASE_URL
        scope: BUILD_TIME
        type: SECRET
      - key: VITE_SUPABASE_PUBLISHABLE_KEY
        scope: BUILD_TIME
        type: SECRET
      - key: VITE_SUPABASE_PROJECT_ID
        scope: BUILD_TIME
        type: SECRET
    routes:
      - path: /
EOF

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
echo "📋 DigitalOcean App Platform Setup:"
echo ""
echo "1. Go to https://cloud.digitalocean.com/apps"
echo "2. Click 'Create App'"
echo "3. Connect your GitHub repository"
echo "4. Select 'Static Site' as the type"
echo "5. Configure:"
echo "   - Build Command: npm run build"
echo "   - Output Directory: dist"
echo "6. Add environment variables:"
echo "   - VITE_SUPABASE_URL"
echo "   - VITE_SUPABASE_PUBLISHABLE_KEY"
echo "   - VITE_SUPABASE_PROJECT_ID"
echo "7. Click 'Create Resources'"
echo ""
echo "Or use the doctl CLI:"
echo "   doctl apps create --spec .do/app.yaml"
echo ""
