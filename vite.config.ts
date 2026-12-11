import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import pkg from './package.json' with { type: 'json' };
import { pyodideAssets } from './scripts/pyodide-assets.mjs';

export default defineConfig({
  plugins: [react(), tailwindcss(), pyodideAssets()],
  worker: { format: 'es' },
  // Single source of truth for version & edition injected at build time.
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __IS_EXAM_EDITION__: JSON.stringify(process.env.VITE_EXAM_EDITION === 'true'),
    // Optional cloud: point local tests at another API
    __CLOUD_API_BASE__: JSON.stringify(process.env.VITE_CLOUD_API_BASE || 'https://cloud.best-tools.app/api/v1'),
  },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    // Local cloud tests without CORS: CLOUD_PROXY_TARGET=https://cloud.best-tools.app VITE_CLOUD_API_BASE=/cloud-api/api/v1
    proxy: process.env.CLOUD_PROXY_TARGET
      ? {
          '/cloud-api': {
            target: process.env.CLOUD_PROXY_TARGET,
            changeOrigin: true,
            rewrite: (path: string) => path.replace(/^\/cloud-api/, ''),
          },
        }
      : undefined,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
