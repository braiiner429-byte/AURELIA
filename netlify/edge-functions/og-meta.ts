import type { Context } from 'https://edge.netlify.com';

const BOT_UA_PATTERN =
  /Googlebot|Bingbot|bingpreview|DuckDuckBot|YandexBot|Slurp|Applebot|WhatsApp|facebookexternalhit|Facebot|Twitterbot|TelegramBot|Slackbot|LinkedInBot|Discordbot|Pinterest|OAI-SearchBot|PerplexityBot/i;

const RESERVED_PREFIXES = new Set([
  '',
  'admin',
  'demo',
  'lite',
  'experiencias',
  'boda',
  'xv',
  'cumpleanos',
  'baby-shower',
  'graduacion',
  'corporativo',
  'marble',
  'screen',
  'privacidad',
  'terminos',
  'assets',
  'images',
  'audio',
  'qr-demo',
]);

const STATIC_OG_META: Record<string, { title: string; description: string; image: string }> = {
  '/': {
    title: 'AUREVIA — Invitaciones Digitales de Lujo y Experiencias Interactivas para Bodas y Eventos en Colombia',
    description:
      'Invitaciones digitales personalizadas con RSVP, álbum colaborativo QR (Aurevia Social), juegos interactivos (Aurevia Play) y pantalla gigante en vivo para bodas, XV años, cumpleaños y eventos.',
    image: '/images/og/og-home.jpg',
  },
  '/experiencias': {
    title: 'Experiencias Interactivas para Bodas, XV Años y Fiestas · AUREVIA',
    description:
      'Explora experiencias digitales para celebraciones en Colombia: invitaciones interactivas, fotos con QR en mesas, juegos por mesa y pantalla gigante en vivo.',
    image: '/images/og/og-experiencias.jpg',
  },
  '/lite': {
    title: 'Aurevia Lite · Invitaciones Digitales y Experiencias para Eventos',
    description: 'Conoce Aurevia, prueba la invitación digital insignia y explora Aurevia Social, Play y Live en modo ligero.',
    image: '/images/og/og-home.jpg',
  },
  '/demo': {
    title: 'Demos de Invitaciones Digitales para Bodas, XV Años y Fiestas · AUREVIA',
    description:
      'Prueba en vivo nuestras invitaciones digitales y experiencias interactivas para bodas, XV años, cumpleaños, baby shower, graduaciones y eventos corporativos.',
    image: '/images/og/og-experiencias.jpg',
  },
  '/boda': {
    title: 'Valeria & Alejandro · Boda Luxury Classic',
    description:
      'Vive la experiencia de una boda digital: invitación con sobre sellado, confirmación por WhatsApp, fotos y juegos en vivo.',
    image: '/images/og/og-boda.jpg',
  },
  '/boda/pantalla': {
    title: 'Valeria & Alejandro · Pantalla Gigante de Boda',
    description: 'Proyección en vivo de fotografías, dedicatorias y momentos de la celebración.',
    image: '/images/og/og-boda.jpg',
  },
  '/xv': {
    title: 'Los XV de Isabella · Royal Emerald',
    description:
      'Descubre unos XV años diferentes con apertura esmeralda, galería colaborativa, juegos por mesas y pantalla gigante.',
    image: '/images/og/og-xv.jpg',
  },
  '/xv/pantalla': {
    title: 'Los XV de Isabella · Pantalla Gigante',
    description: 'Proyección en vivo para unos XV años inolvidables.',
    image: '/images/og/og-xv.jpg',
  },
  '/cumpleanos': {
    title: 'Golden Night · 40 Años',
    description:
      'Explora una celebración nocturna en grafito y oro con cabina musical, competencias por mesa y pantalla en vivo.',
    image: '/images/og/og-cumpleanos.jpg',
  },
  '/cumpleanos/pantalla': {
    title: 'Golden Night · Pantalla Gigante',
    description: 'Proyección en vivo de gala nocturna Golden Night.',
    image: '/images/og/og-cumpleanos.jpg',
  },
  '/baby-shower': {
    title: 'Baby Shower de Emma · Demostración Aurevia',
    description: 'Invitación digital, confirmación por WhatsApp y álbum colaborativo privado.',
    image: '/images/og/og-experiencias.jpg',
  },
  '/graduacion': {
    title: 'Graduación de Valentina · Demostración Aurevia',
    description: 'Invitación digital y experiencia interactiva para celebrar tu graduación.',
    image: '/images/og/og-experiencias.jpg',
  },
  '/corporativo': {
    title: 'Aurevia Business Summit · Demostración Corporativa',
    description: 'Experiencia digital integral para eventos corporativos, acreditación QR y pantalla en vivo.',
    image: '/images/og/og-experiencias.jpg',
  },
  '/marble': {
    title: 'Marble Signature · Boda Editorial Aurevia',
    description: 'Invitación digital editorial de lujo con confirmación y experiencia interactiva.',
    image: '/images/og/og-boda.jpg',
  },
};

const DEMO_META: Record<string, { title: string; description: string; image: string }> = {
  'boda-valeria-alejandro': {
    title: 'Valeria & Alejandro · Boda Luxury Classic',
    description:
      'Vive la experiencia de una boda digital: invitación con sobre sellado, confirmación por WhatsApp, fotos y juegos en vivo.',
    image: '/images/og/og-boda.jpg',
  },
  'xv-isabella': {
    title: 'Los XV de Isabella · Royal Emerald',
    description:
      'Descubre unos XV años diferentes con apertura esmeralda, galería colaborativa, juegos por mesas y pantalla gigante.',
    image: '/images/og/og-xv.jpg',
  },
  'cumpleanos-golden-night': {
    title: 'Golden Night · 40 Años',
    description:
      'Explora una celebración nocturna en grafito y oro con cabina musical, competencias por mesa y pantalla en vivo.',
    image: '/images/og/og-cumpleanos.jpg',
  },
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export default async function handler(request: Request, context: Context) {
  const ua = request.headers.get('user-agent') || '';
  if (!BOT_UA_PATTERN.test(ua)) {
    return context.next();
  }

  const url = new URL(request.url);
  const path = url.pathname;

  if (
    path.startsWith('/admin') ||
    path.startsWith('/assets') ||
    path.startsWith('/images') ||
    path.startsWith('/audio')
  ) {
    return context.next();
  }

  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) {
    return response;
  }

  const publicOrigin =
    (Deno.env.get('VITE_PUBLIC_DOMAIN') || '').replace(/\/+$/, '') || url.origin;

  let metaTitle =
    'AUREVIA — Tu celebración comienza con una invitación y termina con recuerdos inolvidables';
  let metaDescription =
    'Invitaciones digitales personalizadas, fotografías compartidas por tus invitados, juegos, música y experiencias únicas.';
  let metaImage = `${publicOrigin}/images/og/og-home.jpg`;
  let metaRobots = 'index, follow';

  const normalizedPath = path.length > 1 ? path.replace(/\/+$/, '') : path;

  // 1. Rutas comerciales y experiencias cortas
  if (STATIC_OG_META[normalizedPath]) {
    const s = STATIC_OG_META[normalizedPath];
    metaTitle = s.title;
    metaDescription = s.description;
    metaImage = `${publicOrigin}${s.image}`;
  } else {
    // 2. Demos clásicas (/demo/:slug)
    const demoMatch = path.match(/^\/demo\/([^/]+)/);
    if (demoMatch && DEMO_META[demoMatch[1]]) {
      const d = DEMO_META[demoMatch[1]];
      metaTitle = d.title;
      metaDescription = d.description;
      metaImage = `${publicOrigin}${d.image}`;
    } else {
      // 3. Rutas de eventos (/e/:slug o /:slug)
      const parts = path.split('/').filter(Boolean);
      const candidateSlug = parts[0] === 'e' ? parts[1] : parts[0];

      if (candidateSlug && !RESERVED_PREFIXES.has(candidateSlug)) {
        const supabaseUrl = Deno.env.get('VITE_SUPABASE_URL');
        const supabaseKey = Deno.env.get('VITE_SUPABASE_ANON_KEY');

        if (supabaseUrl && supabaseKey) {
          try {
            const rpcRes = await fetch(`${supabaseUrl}/rest/v1/rpc/validate_guest_event_access`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                apikey: supabaseKey,
                Authorization: `Bearer ${supabaseKey}`,
              },
              body: JSON.stringify({ p_slug: candidateSlug, p_pin: null }),
            });

            if (rpcRes.ok) {
              const rows = (await rpcRes.json()) as Array<{
                title?: string;
                subtitle?: string;
                require_guest_pin?: boolean;
                access_granted?: boolean;
                published_config?: {
                  honorees?: string;
                  subtitle?: string;
                  linkSettings?: {
                    ogTitle?: string;
                    ogDescription?: string;
                    ogIsPrivateGeneric?: boolean;
                  };
                };
              }>;

              const ev = rows?.[0];
              if (!ev || ev.require_guest_pin || !ev.access_granted || ev.published_config?.linkSettings?.ogIsPrivateGeneric) {
                metaTitle = 'Invitación Privada';
                metaDescription = 'Ingresa con tu enlace personal o código de acceso para ver los detalles.';
                metaRobots = 'noindex, nofollow';
              } else {
                const cfg = ev.published_config ?? {};
                const ls = cfg.linkSettings ?? {};
                metaTitle = ls.ogTitle?.trim() || `${cfg.honorees || ev.title} · ${ev.title}`;
                metaDescription =
                  ls.ogDescription?.trim() ||
                  cfg.subtitle ||
                  ev.subtitle ||
                  'Abre tu invitación digital, confirma tu asistencia y descubre los detalles.';
                metaRobots = 'noindex, nofollow';
              }
            }
          } catch {
            // Mantener metadatos seguros por defecto si hay error de red
          }
        }
      }
    }
  }

  let html = await response.text();
  const safeTitle = escapeHtml(metaTitle);
  const safeDesc = escapeHtml(metaDescription);
  const safeImg = escapeHtml(metaImage);
  const safeUrl = escapeHtml(`${publicOrigin}${path}`);

  const ogBlock = `
    <title>${safeTitle}</title>
    <meta name="robots" content="${metaRobots}" />
    <meta name="description" content="${safeDesc}" />
    <link rel="canonical" href="${safeUrl}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${safeUrl}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImg}" />
    <meta property="og:image:alt" content="${safeTitle}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
  `;

  // Reemplazar título, canonical y etiquetas OG existentes antes de </head>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, '');
  html = html.replace(/<link[^>]+rel="canonical"[^>]*>/gi, '');
  html = html.replace(/<meta[^>]+name="robots"[^>]*>/gi, '');
  html = html.replace(/<meta[^>]+property="og:[^"]+"[^>]*>/gi, '');
  html = html.replace(/<meta[^>]+name="description"[^>]*>/gi, '');
  html = html.replace('</head>', `${ogBlock}\n  </head>`);

  return new Response(html, {
    status: response.status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=60',
    },
  });
}
