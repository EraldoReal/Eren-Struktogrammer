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
  },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
