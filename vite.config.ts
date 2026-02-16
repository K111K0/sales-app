import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import viteCompression from 'vite-plugin-compression';

export default defineConfig(({ mode }) => {
    loadEnv(mode, '.', '');
    return {
      server: {
        port: 9090,
        host: '0.0.0.0',
      },
      plugins: [
        react(),
        viteCompression({
          algorithm: 'brotliCompress',
          ext: '.br',
          threshold: 10240,
          deleteOriginFile: false,
        }),
        viteCompression({
          algorithm: 'gzip',
          ext: '.gz',
          threshold: 10240,
          deleteOriginFile: false,
        })
      ],
      resolve: {
        alias: {
        '@': path.resolve(__dirname, '.'),
        }
      },
      build: {
        minify: 'esbuild',
        rollupOptions: {
          input: {
            main: path.resolve(__dirname, 'index.html'),
            sales: path.resolve(__dirname, 'sales/index.html'),
            admin: path.resolve(__dirname, 'admin/index.html')
          },
          output: {
            manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'ui-libs': ['lucide-react', 'sonner'],
            'supabase': ['@supabase/supabase-js'],
            'charts': ['recharts', 'd3'],
            'ai': ['@google/genai']
            }
          }
        },
        reportCompressedSize: false,
        chunkSizeWarningLimit: 500
      },
    };
});
