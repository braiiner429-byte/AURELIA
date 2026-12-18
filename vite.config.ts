import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import os from 'node:os';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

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
  // Estado en servidor local para Aurevia Social con deduplicación real de reacciones por (mediaId, actorKey)
  const socialStores = new Map<
    string,
    {
      photos: Array<Record<string, unknown>>;
      dedications: Array<Record<string, unknown>>;
      reactions: Map<string, Set<string>>;
      comments: Array<{
        id: string;
        eventId: string;
        mediaId: string;
        authorKey: string;
        authorName: string;
        body: string;
        moderationStatus: string;
        createdAt: string;
      }>;
      updatedAtMs: number;
    }
  >();

  function getOrCreateSocialStore(slug: string) {
    let st = socialStores.get(slug);
    if (!st) {
      st = {
        photos: [],
        dedications: [],
        reactions: new Map(),
        comments: [],
        updatedAtMs: Date.now(),
      };
      socialStores.set(slug, st);
    }
    return st;
  }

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

          if (url.startsWith('/__aurevia_local_sync/social/')) {
            const rest = url.replace('/__aurevia_local_sync/social/', '').trim();
            const [rawSlug, action = 'state'] = rest.split('/');
            const slug = decodeURIComponent(rawSlug || '');
            if (!slug) return sendJson(res, 400, { error: 'Missing slug' });
            const store = getOrCreateSocialStore(slug);

            if (action === 'state' && req.method === 'GET') {
              const query = new URL(req.url ?? '', 'http://localhost').searchParams;
              const actorKey = query.get('actorKey') ?? '';
              const reactionsObj: Record<string, { count: number; likedByMe: boolean }> = {};
              for (const [mediaId, actors] of store.reactions.entries()) {
                reactionsObj[mediaId] = {
                  count: actors.size,
                  likedByMe: Boolean(actorKey && actors.has(actorKey)),
                };
              }
              return sendJson(res, 200, {
                ok: true,
                photos: store.photos,
                dedications: store.dedications,
                reactions: reactionsObj,
                comments: store.comments,
                updatedAtMs: store.updatedAtMs,
              });
            }

            if (action === 'photo' && req.method === 'POST') {
              const body = (await readJsonBody(req)) as { photo?: Record<string, unknown> } | null;
              if (!body?.photo || typeof body.photo.id !== 'string') {
                return sendJson(res, 400, { error: 'Invalid photo payload' });
              }
              const existsIdx = store.photos.findIndex((p) => p.id === body.photo!.id);
              if (existsIdx >= 0) {
                store.photos[existsIdx] = { ...store.photos[existsIdx], ...body.photo };
              } else {
                store.photos.unshift(body.photo);
              }
              store.updatedAtMs = Date.now();
              return sendJson(res, 200, { ok: true, photo: body.photo });
            }

            if (action === 'moderate-photo' && req.method === 'POST') {
              const body = (await readJsonBody(req)) as {
                ids?: string[];
                patch?: Record<string, unknown>;
                deleteIds?: string[];
              } | null;
              if (body?.deleteIds?.length) {
                const del = new Set(body.deleteIds);
                store.photos = store.photos.filter((p) => !del.has(String(p.id)));
              } else if (body?.ids?.length && body.patch) {
                const target = new Set(body.ids);
                store.photos = store.photos.map((p) =>
                  target.has(String(p.id)) ? { ...p, ...body.patch } : p,
                );
              }
              store.updatedAtMs = Date.now();
              return sendJson(res, 200, { ok: true });
            }

            if (action === 'reaction' && req.method === 'POST') {
              const body = (await readJsonBody(req)) as {
                mediaId?: string;
                actorKey?: string;
              } | null;
              const mediaId = body?.mediaId?.trim();
              const actorKey = body?.actorKey?.trim();
              if (!mediaId || !actorKey || actorKey.length < 4) {
                return sendJson(res, 400, { error: 'Invalid reaction actor or mediaId' });
              }
              let actors = store.reactions.get(mediaId);
              if (!actors) {
                actors = new Set<string>();
                store.reactions.set(mediaId, actors);
              }
              let liked = false;
              if (actors.has(actorKey)) {
                actors.delete(actorKey);
                liked = false;
              } else {
                actors.add(actorKey);
                liked = true;
              }
              store.updatedAtMs = Date.now();
              return sendJson(res, 200, { ok: true, liked, count: actors.size });
            }

            if (action === 'comment' && req.method === 'POST') {
              const body = (await readJsonBody(req)) as {
                mediaId?: string;
                eventId?: string;
                authorKey?: string;
                authorName?: string;
                body?: string;
                moderationStatus?: string;
              } | null;
              const text = body?.body?.trim() ?? '';
              const authorKey = body?.authorKey?.trim() ?? '';
              const authorName = body?.authorName?.trim() ?? '';
              if (!body?.mediaId || !text || text.length > 280 || authorKey.length < 4 || authorName.length < 2) {
                return sendJson(res, 400, { error: 'Datos de comentario inválidos' });
              }
              const created = {
                id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                eventId: body.eventId || slug,
                mediaId: body.mediaId,
                authorKey,
                authorName,
                body: text,
                moderationStatus: body.moderationStatus || 'approved',
                createdAt: new Date().toISOString(),
              };
              store.comments.push(created);
              store.updatedAtMs = Date.now();
              return sendJson(res, 200, { ok: true, comment: created });
            }

            if (action === 'delete-comment' && req.method === 'POST') {
              const body = (await readJsonBody(req)) as {
                commentId?: string;
                actorKey?: string;
                isAdmin?: boolean;
              } | null;
              const target = store.comments.find((c) => c.id === body?.commentId);
              if (!target) return sendJson(res, 404, { error: 'Comentario no encontrado' });
              if (!body?.isAdmin && target.authorKey !== body?.actorKey) {
                return sendJson(res, 403, { error: 'Solo el autor o el administrador puede eliminar este comentario' });
              }
              store.comments = store.comments.filter((c) => c.id !== body?.commentId);
              store.updatedAtMs = Date.now();
              return sendJson(res, 200, { ok: true });
            }

            if (action === 'moderate-comment' && req.method === 'POST') {
              const body = (await readJsonBody(req)) as {
                commentId?: string;
                moderationStatus?: string;
              } | null;
              store.comments = store.comments.map((c) =>
                c.id === body?.commentId && body.moderationStatus
                  ? { ...c, moderationStatus: body.moderationStatus }
                  : c,
              );
              store.updatedAtMs = Date.now();
              return sendJson(res, 200, { ok: true });
            }

            if (action === 'dedication' && req.method === 'POST') {
              const body = (await readJsonBody(req)) as { dedication?: Record<string, unknown> } | null;
              if (!body?.dedication || typeof body.dedication.id !== 'string') {
                return sendJson(res, 400, { error: 'Dedicatoria inválida' });
              }
              store.dedications.unshift(body.dedication);
              store.updatedAtMs = Date.now();
              return sendJson(res, 200, { ok: true, dedication: body.dedication });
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

function aureviaLiteRoute(): Plugin {
  const rewrite = (request: IncomingMessage, _response: ServerResponse, next: () => void) => {
    request.url = request.url?.replace(/^\/lite\/?(?=\?|$)/, '/lite.html');
    next();
  };
  return {
    name: 'aurevia-lite-route',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

function aureviaSocialExperienceRoute(): Plugin {
  const rewrite = (request: IncomingMessage, _response: ServerResponse, next: () => void) => {
    request.url = request.url?.replace(/^\/social-experience\/?(?=\?|$)/, '/social-experience/index.html');
    next();
  };
  return {
    name: 'aurevia-social-experience-route',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

function aureviaMotionLab(includeInPreview: boolean): Plugin {
  const rewrite = (request: IncomingMessage, _response: ServerResponse, next: () => void) => {
    request.url = request.url?.replace(/^\/demo\/aurevia-motion\/?(?=\?|$)/, '/motion-lab.html');
    next();
  };
  return {
    name: 'aurevia-motion-lab',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      if (includeInPreview) server.middlewares.use(rewrite);
    },
  };
}

export default defineConfig(({ mode }) => ({
  build: {
    rollupOptions: {
      input: mode === 'motion-lab'
        ? { motion: path.resolve(projectRoot, 'motion-lab.html') }
        : { main: path.resolve(projectRoot, 'index.html'), lite: path.resolve(projectRoot, 'lite.html') },
    },
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    proxy: mode === 'play-local' ? {
      '/__play_supabase': {
        target: 'http://127.0.0.1:54321',
        changeOrigin: true,
        rewrite: (url) => url.replace(/^\/__play_supabase/, ''),
      },
    } : undefined,
  },
  preview: {
    host: true,
    port: 4173,
    strictPort: true,
  },
  plugins: [react(), aureviaLiteRoute(), aureviaSocialExperienceRoute(), aureviaMotionLab(mode === 'motion-lab'), aureviaLocalPlaySyncPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(projectRoot, './src'),
    },
  },
}));
