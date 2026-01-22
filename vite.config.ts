import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  esbuild: {
    target: 'esnext',
  },
  build: {
    target: 'esnext',
    minify: 'esbuild',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Monaco editor - very large
          if (id.includes('@monaco-editor') || id.includes('monaco-editor')) {
            return 'monaco';
          }
          // Charts
          if (id.includes('recharts') || id.includes('d3-')) {
            return 'charts';
          }
          // Animation
          if (id.includes('framer-motion')) {
            return 'motion';
          }
          // Supabase
          if (id.includes('@supabase')) {
            return 'supabase';
          }
          // Radix UI components
          if (id.includes('@radix-ui')) {
            return 'radix';
          }
          // React core (keep React + ReactDOM + scheduler together to avoid init-order issues)
          if (
            id.includes('/node_modules/react/') ||
            id.includes('/node_modules/react-dom/') ||
            id.includes('/node_modules/scheduler/') ||
            id.includes('react-dom') ||
            id.includes('react-router')
          ) {
            return 'react-vendor';
          }
          // Admin pages - separate chunk for lazy loading
          if (id.includes('/pages/admin/')) {
            return 'admin';
          }
          // Other vendor libraries
          if (id.includes('node_modules')) {
            return 'vendor';
          }
        },
      },
    },
    chunkSizeWarningLimit: 2000,
  },
}));
