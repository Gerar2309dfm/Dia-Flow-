import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./frontend', import.meta.url));
const outDir = fileURLToPath(new URL('./dist', import.meta.url));
const api = (process.env.PUBLIC_API_URL || process.env.VITE_PUBLIC_API_URL || '').replace(/\/$/, '');
if (api && !/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[\w/-]*)?$/i.test(api)) {
  throw new Error('PUBLIC_API_URL debe ser una URL HTTPS válida.');
}
export default defineConfig({
  root,
  plugins: [react()],
  define: { 'import.meta.env.VITE_PUBLIC_API_URL': JSON.stringify(api) },
  server: {
    host: '0.0.0.0', port: 5173, strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${process.env.API_PORT || 5174}` },
  },
  build: { outDir, emptyOutDir: true },
});
