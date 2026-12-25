import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Connect, type Plugin } from 'vite';

const workspace = path.resolve(import.meta.dirname, '..', '..');

/** Serves the real API from the dev server, so `pnpm dev` is the whole stack. */
function api(): Plugin {
  const mount = async (middlewares: Connect.Server) => {
    process.env.LOCAL_DB_DIR ??= path.join(workspace, '.data', 'pg');
    const { nodeHandler } = await import('../../server/node.mjs');
    middlewares.use('/api', (req, res, next) => void nodeHandler(req, res).catch(next));
  };
  return {
    name: 'portfolio-api',
    configureServer: (server) => mount(server.middlewares),
    configurePreviewServer: (server) => mount(server.middlewares),
  };
}

const port = Number(process.env.PORT ?? 5173);

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), api()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      '@content': path.join(workspace, 'content'),
    },
  },
  build: { outDir: 'dist/public', emptyOutDir: true },
  server: { port, host: '0.0.0.0', allowedHosts: true },
  preview: { port, host: '0.0.0.0', allowedHosts: true },
});
