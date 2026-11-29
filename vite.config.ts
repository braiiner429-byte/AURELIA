import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import os from 'node:os';
import type { IncomingMessage, ServerResponse } from 'node:http';

function getLocalIpv4Addresses(): string[] {
  const nets = os.networkInterfaces();
  const ips: string[] = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      const isV4 = net.family === 'IPv4';
      if (isV4 && !net.internal && !net.address.startsWith('169.254.')) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : null);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, data: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

/**
 * Puente local exclusivo de desarrollo (`vite dev`) para sincronizar eventos de prueba
 * y sesiones de Aurevia Play V2 entre PC, iPad y celular en la misma red Wi-Fi.
 * No se incluye en builds de producción ni toca Supabase remoto.
 */
function aureviaLocalPlaySyncPlugin(): Plugin {
  let sharedEvents: unknown[] | null = null;
  const sharedSessions = new Map<string, unknown>();

  return {
    name: 'aurevia-local-play-sync',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0] ?? '';
        if (!url.startsWith('/__aurevia_local_sync/')) {
          return next();
        }

        try {
          if (url === '/__aurevia_local_sync/info' && req.method === 'GET') {
            return sendJson(res, 200, {
              ok: true,
              lanIps: getLocalIpv4Addresses(),
              port: 5173,
              mode: 'local_dev',
            });
          }

          if (url === '/__aurevia_local_sync/events') {
            if (req.method === 'GET') {
              return sendJson(res, 200, { events: sharedEvents });
            }
            if (req.method === 'POST') {
              const body = (await readJsonBody(req)) as { events?: unknown[] } | null;
              if (body && Array.isArray(body.events)) {
                sharedEvents = body.events;
              }
              return sendJson(res, 200, { ok: true, count: sharedEvents?.length ?? 0 });
            }
          }

          if (url.startsWith('/__aurevia_local_sync/session/')) {
            const slug = decodeURIComponent(
              url.replace('/__aurevia_local_sync/session/', '').trim(),
            );
            if (!slug) return sendJson(res, 400, { error: 'Missing slug' });

            if (req.method === 'GET') {
              return sendJson(res, 200, { state: sharedSessions.get(slug) ?? null });
            }
            if (req.method === 'POST') {
              const body = (await readJsonBody(req)) as { state?: unknown } | null;
              if (body && body.state && typeof body.state === 'object') {
                sharedSessions.set(slug, body.state);
              }
              return sendJson(res, 200, { ok: true });
            }
            if (req.method === 'DELETE') {
              sharedSessions.delete(slug);
              return sendJson(res, 200, { ok: true });
            }
          }

          return sendJson(res, 404, { error: 'Unknown sync endpoint' });
        } catch (err) {
          return sendJson(res, 500, {
            error: err instanceof Error ? err.message : 'Sync error',
          });
        }
      });
    },
  };
}

export default defineConfig({
  server: {
    host: true,
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: true,
    port: 4173,
    strictPort: true,
  },
  plugins: [react(), aureviaLocalPlaySyncPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
