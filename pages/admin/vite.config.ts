import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import viteCompression from 'vite-plugin-compression';
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_');
  return {
    server: {
      port: 9000,
      host: '0.0.0.0',
    },
    plugins: [
      react(),
      tailwindcss(),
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
        output: {
          manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'ui-libs': ['lucide-react']
          }
        }
      },
      reportCompressedSize: false,
      chunkSizeWarningLimit: 500
    }
  };
});
