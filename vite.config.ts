import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * In sviluppo le function di `api/` non girano: questo plugin emula
 * `/api/admin` (login) e `/api/settings` (indirizzo email) in memoria, così si
 * provano il pannello e il campo email anche qui. Sul sito pubblicato
 * rispondono `api/admin.js`, `api/settings.js` e lo store condiviso.
 */
const apiDev = (): Plugin => ({
  name: 'api-dev',
  configureServer(server) {
    // Legge anche il file .env: `npm run dev` non lo mette in process.env.
    const env = loadEnv(server.config.mode, process.cwd(), '');
    const password = env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || 'DolciAngelo2026!';
    let notifyEmail = '';

    const json = (res: { end: (body: string) => void }, status: number, body: unknown) => {
      res.statusCode = status;
      res.end(JSON.stringify(body));
    };

    server.middlewares.use('/api/admin', (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');

      if (req.method === 'DELETE') {
        json(res, 200, { ok: true });
        return;
      }
      if (req.method !== 'POST') {
        json(res, 405, { error: 'method_not_allowed' });
        return;
      }

      let raw = '';
      req.on('data', (chunk) => {
        raw += chunk;
      });
      req.on('end', () => {
        try {
          const body = JSON.parse(raw || '{}') as { password?: string };
          if (String(body.password ?? '') !== password) {
            json(res, 401, { error: 'bad_password' });
            return;
          }
          json(res, 200, { ok: true });
        } catch {
          json(res, 400, { error: 'invalid_body' });
        }
      });
    });

    server.middlewares.use('/api/settings', (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');

      if (req.method === 'GET') {
        json(res, 200, { notifyEmail });
        return;
      }
      if (req.method !== 'POST') {
        json(res, 405, { error: 'method_not_allowed' });
        return;
      }

      let raw = '';
      req.on('data', (chunk) => {
        raw += chunk;
      });
      req.on('end', () => {
        try {
          const body = JSON.parse(raw || '{}') as { notifyEmail?: string };
          const email = String(body.notifyEmail ?? '').trim().slice(0, 160);
          if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
            json(res, 400, { error: 'bad_email' });
            return;
          }
          notifyEmail = email;
          json(res, 200, { ok: true, notifyEmail });
        } catch {
          json(res, 400, { error: 'invalid_body' });
        }
      });
    });
  },
});

export default defineConfig({
  plugins: [react(), apiDev()],
  server: { port: 5173 },
});
