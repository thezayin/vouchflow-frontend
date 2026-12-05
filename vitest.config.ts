import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@vouchflow/core-domain': path.resolve(import.meta.dirname, 'packages/core-domain/src/index.ts'),
      '@vouchflow/core-data': path.resolve(import.meta.dirname, 'packages/core-data/src/index.ts'),
      '@vouchflow/core-ui': path.resolve(import.meta.dirname, 'packages/core-ui/src/index.ts'),
      '@vouchflow/feature-docs': path.resolve(import.meta.dirname, 'packages/feature-docs/src/index.ts'),
      '@vouchflow/feature-auth': path.resolve(import.meta.dirname, 'packages/feature-auth/src/index.ts'),
      '@vouchflow/feature-dashboard': path.resolve(import.meta.dirname, 'packages/feature-dashboard/src/index.ts'),
      '@vouchflow/feature-admin': path.resolve(import.meta.dirname, 'packages/feature-admin/src/index.ts'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['packages/**/*.test.{ts,tsx}', 'apps/**/*.test.{ts,tsx}'],
  },
});
