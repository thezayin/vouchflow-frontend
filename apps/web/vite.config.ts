import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@vouchflow/core-domain': path.resolve(import.meta.dirname, '../../packages/core-domain/src/index.ts'),
      '@vouchflow/core-data': path.resolve(import.meta.dirname, '../../packages/core-data/src/index.ts'),
      '@vouchflow/core-ui': path.resolve(import.meta.dirname, '../../packages/core-ui/src/index.ts'),
      '@vouchflow/feature-docs': path.resolve(import.meta.dirname, '../../packages/feature-docs/src/index.ts'),
      '@vouchflow/feature-auth': path.resolve(import.meta.dirname, '../../packages/feature-auth/src/index.ts'),
      '@vouchflow/feature-dashboard': path.resolve(import.meta.dirname, '../../packages/feature-dashboard/src/index.ts'),
      '@vouchflow/feature-marketing': path.resolve(import.meta.dirname, '../../packages/feature-marketing/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});
