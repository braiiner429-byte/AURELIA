import {
  buildClientInviteEmail,
  buildExistingClientAccessEmail,
} from './_lib/aureviaEmailTemplates';

/**
 * Netlify Function protegida: POST /.netlify/functions/invite-client
 * - Sin dependencias npm externas (100% fetch nativo contra Supabase Auth Admin + PostgREST + Resend).
 * - Requiere JWT válido de un superadministrador verificado en `profiles`.
 * - Usa SUPABASE_SERVICE_ROLE_KEY exclusivamente en servidor (nunca en navegador).
 * - Genera/envía invitación oficial de Supabase Auth (Resend si RESEND_API_KEY existe, o /auth/v1/invite nativo).
 * - Solo marca `invite_status = 'sent'` cuando el proveedor acepta realmente el envío.
 */
interface InviteRequestBody {
  eventId?: string;
  email?: string;
  clientName?: string;
  resend?: boolean;
}

interface SupabaseAuthUser {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  is_anonymous?: boolean;
}

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function sbFetch<T = unknown>(
  baseUrl: string,
  path: string,
  serviceRoleKey: string,
  options: {
    method?: string;
    bearer?: string;
    body?: unknown;
    prefer?: string;
  } = {},
): Promise<{ ok: boolean; status: number; data: T | null; errorText: string }> {
  const headers: Record<string, string> = {
    apikey: serviceRoleKey,
  };
  const authToken = options.bearer ?? (serviceRoleKey.startsWith('eyJ') ? serviceRoleKey : '');
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.prefer) {
    headers.Prefer = options.prefer;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const rawText = await res.text();
  let parsed: T | null = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as T;
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    const errObj = parsed as { msg?: string; message?: string; error_description?: string; error?: string } | null;
    const errorText =
      errObj?.msg ||
      errObj?.message ||
      errObj?.error_description ||
      errObj?.error ||
      rawText ||
      `HTTP ${res.status}`;
    return { ok: false, status: res.status, data: parsed, errorText };
  }

  return { ok: true, status: res.status, data: parsed, errorText: '' };
}

async function sendViaResend(params: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: true; id?: string } | { ok: false; error: string }> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: params.from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string; error?: string };
  if (!res.ok) {
    return { ok: false, error: data.message || data.error || `Error HTTP ${res.status} en proveedor de correo.` };
  }
  return { ok: true, id: data.id };
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse(405, { error: 'Método no permitido.' });
  }

  const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const siteUrl = (
    process.env.VITE_PUBLIC_SITE_URL ||
    process.env.URL ||
    'https://aureviaeventos.netlify.app'
  ).replace(/\/+$/, '');

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(503, {
      code: 'SERVER_CONFIG_MISSING',
      error: 'Falta configurar SUPABASE_SERVICE_ROLE_KEY en las variables de entorno de servidor de Netlify.',
    });
  }

  const authHeader = req.headers.get('authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!bearer) {
    return jsonResponse(401, { error: 'Sesión administrativa requerida.' });
  }

  // 1. Verificar JWT y rol superadmin mediante la función oficial public.is_superadmin() de Supabase
  const callerRes = await sbFetch<SupabaseAuthUser>(supabaseUrl, '/auth/v1/user', serviceRoleKey, {
    bearer,
  });
  if (!callerRes.ok || !callerRes.data?.id) {
    return jsonResponse(401, { error: 'Token administrativo inválido o expirado.' });
  }
  const callerId = callerRes.data.id;

  const isSuperRes = await sbFetch<boolean>(
    supabaseUrl,
    '/rest/v1/rpc/is_superadmin',
    serviceRoleKey,
    { method: 'POST', bearer, body: {} },
  );
  let isAuthorizedAdmin = isSuperRes.ok && isSuperRes.data === true;
  if (!isAuthorizedAdmin) {
    const profileRes = await sbFetch<Array<{ role?: string }>>(
      supabaseUrl,
      `/rest/v1/profiles?id=eq.${encodeURIComponent(callerId)}&select=role&limit=1`,
      serviceRoleKey,
    );
    isAuthorizedAdmin =
      profileRes.ok &&
      (profileRes.data?.[0]?.role === 'superadmin' || profileRes.data?.[0]?.role === 'admin');
  }
  if (!isAuthorizedAdmin) {
    return jsonResponse(403, { error: 'Solo el administrador de Aurevia puede autorizar clientes.' });
  }

  // 2. Validar payload
  const body = (await req.json().catch(() => ({}))) as InviteRequestBody;
  const eventId = (body.eventId || '').trim();
  const email = (body.email || '').trim().toLowerCase();
  const clientName = (body.clientName || '').trim().slice(0, 120);

  if (!eventId || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return jsonResponse(400, { error: 'Indica un evento válido y un correo electrónico correcto.' });
  }

  const evRes = await sbFetch<Array<{ id: string; slug: string; title: string }>>(
    supabaseUrl,
    `/rest/v1/events?id=eq.${encodeURIComponent(eventId)}&select=id,slug,title&limit=1`,
    serviceRoleKey,
    { bearer },
  );
  const ev = evRes.data?.[0];
  if (!evRes.ok) {
    return jsonResponse(502, {
      error: `Error consultando la celebración en Supabase (HTTP ${evRes.status}): ${evRes.errorText}`,
    });
  }
  if (!ev) {
    return jsonResponse(404, { error: 'Celebración no encontrada.' });
  }

  const portalUrl = `${siteUrl}/mi-celebracion/${ev.slug}`;
  const activationRedirect = `${portalUrl}?mode=activate`;

  // 3. Consultar si el usuario ya existe en Supabase Auth
  const usersRes = await sbFetch<{ users?: SupabaseAuthUser[] }>(
    supabaseUrl,
    '/auth/v1/admin/users?page=1&per_page=1000',
    serviceRoleKey,
  );
  const existingUser = (usersRes.data?.users ?? []).find(
    (u) => !u.is_anonymous && (u.email || '').trim().toLowerCase() === email,
  );
  const alreadyVerified = Boolean(existingUser?.email_confirmed_at);

  // 4. Registrar o actualizar autorización en event_client_access sin duplicar filas
  const initialInviteStatus = alreadyVerified ? 'active' : 'pending_send';
  const existingAccessRes = await sbFetch<
    Array<{ id: string; client_name?: string; linked_at?: string | null }>
  >(
    supabaseUrl,
    `/rest/v1/event_client_access?event_id=eq.${encodeURIComponent(ev.id)}&authorized_email=ilike.${encodeURIComponent(email)}&select=id,client_name,linked_at&limit=1`,
    serviceRoleKey,
    { bearer },
  );
  if (!existingAccessRes.ok) {
    return jsonResponse(500, {
      error: `No se pudo consultar la autorización existente: ${existingAccessRes.errorText}`,
    });
  }
  const existingAccess = existingAccessRes.data?.[0];

  const accessPayload = {
    user_id: existingUser?.id ?? null,
    authorized_email: email,
    client_name: clientName || existingAccess?.client_name || '',
    status: alreadyVerified ? 'active' : 'pending',
    invite_status: initialInviteStatus,
    invite_error: null,
    granted_by: callerId,
    granted_at: new Date().toISOString(),
    linked_at: alreadyVerified ? (existingAccess?.linked_at ?? new Date().toISOString()) : null,
    revoked_by: null,
    revoked_at: null,
  };

  const writeRes = existingAccess?.id
    ? await sbFetch(
        supabaseUrl,
        `/rest/v1/event_client_access?id=eq.${encodeURIComponent(existingAccess.id)}`,
        serviceRoleKey,
        { method: 'PATCH', bearer, body: accessPayload, prefer: 'return=minimal' },
      )
    : await sbFetch(supabaseUrl, '/rest/v1/event_client_access', serviceRoleKey, {
        method: 'POST',
        bearer,
        body: { event_id: ev.id, ...accessPayload },
        prefer: 'return=minimal',
      });

  if (!writeRes.ok) {
    return jsonResponse(500, {
      error: `No se pudo registrar la autorización: ${writeRes.errorText}`,
    });
  }

  // 5. Enviar correo real (Resend si está configurado, o /auth/v1/invite nativo de Supabase)
  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  const mailFrom = (process.env.AUREVIA_MAIL_FROM || 'Aurevia Eventos <no-reply@aureviaeventos.com>').trim();

  let finalInviteStatus: 'sent' | 'active' | 'send_error' = alreadyVerified ? 'active' : 'sent';
  let deliveryError: string | null = null;
  let deliveryProvider = 'none';
  let linkedUserId: string | null = existingUser?.id ?? null;

  try {
    if (alreadyVerified) {
      if (resendApiKey) {
        const mail = buildExistingClientAccessEmail({
          clientName: accessPayload.client_name,
          celebrationName: ev.title,
          portalUrl,
        });
        const sent = await sendViaResend({
          apiKey: resendApiKey,
          from: mailFrom,
          to: email,
          subject: mail.subject,
          html: mail.html,
        });
        if (!sent.ok) {
          deliveryError = 'error' in sent ? sent.error : 'Error enviando correo vía Resend.';
        } else {
          deliveryProvider = 'resend';
        }
      }
      finalInviteStatus = 'active';
    } else if (resendApiKey) {
      const linkRes = await sbFetch<{
        id?: string;
        action_link?: string;
        user?: { id?: string };
        properties?: { action_link?: string };
      }>(supabaseUrl, '/auth/v1/admin/generate_link', serviceRoleKey, {
        method: 'POST',
        body: {
          type: 'invite',
          email,
          redirect_to: activationRedirect,
          data: accessPayload.client_name ? { full_name: accessPayload.client_name } : undefined,
        },
      });
      const actionLink = linkRes.data?.action_link || linkRes.data?.properties?.action_link;
      if (!linkRes.ok || !actionLink) {
        throw new Error(linkRes.errorText || 'No se pudo generar el enlace seguro de activación.');
      }

      linkedUserId = linkRes.data?.id || linkRes.data?.user?.id || linkedUserId;
      const mail = buildClientInviteEmail({
        clientName: accessPayload.client_name,
        celebrationName: ev.title,
        activationUrl: actionLink,
      });
      const sent = await sendViaResend({
        apiKey: resendApiKey,
        from: mailFrom,
        to: email,
        subject: mail.subject,
        html: mail.html,
      });
      if (!sent.ok) {
        throw new Error('error' in sent ? sent.error : 'Error enviando correo vía Resend.');
      }
      deliveryProvider = 'resend';
      finalInviteStatus = 'sent';
    } else {
      // Flujo oficial de invitación de Supabase Auth (/auth/v1/invite)
      const inviteRes = await sbFetch<{ id?: string; user?: { id?: string } }>(
        supabaseUrl,
        `/auth/v1/invite?redirect_to=${encodeURIComponent(activationRedirect)}`,
        serviceRoleKey,
        {
          method: 'POST',
          body: {
            email,
            data: accessPayload.client_name ? { full_name: accessPayload.client_name } : undefined,
          },
        },
      );
      if (!inviteRes.ok) {
        throw new Error(inviteRes.errorText || 'Supabase Auth rechazó el envío de la invitación.');
      }
      linkedUserId = inviteRes.data?.id || inviteRes.data?.user?.id || linkedUserId;
      deliveryProvider = 'supabase_smtp';
      finalInviteStatus = 'sent';
    }
  } catch (err) {
    finalInviteStatus = alreadyVerified ? 'active' : 'send_error';
    deliveryError = err instanceof Error ? err.message : 'El proveedor de correo rechazó el envío.';
  }

  // 6. Actualizar estado honesto en event_client_access
  await sbFetch(
    supabaseUrl,
    `/rest/v1/event_client_access?event_id=eq.${encodeURIComponent(ev.id)}&authorized_email=ilike.${encodeURIComponent(email)}`,
    serviceRoleKey,
    {
      method: 'PATCH',
      bearer,
      body: {
        ...(linkedUserId ? { user_id: linkedUserId } : {}),
        invite_status: finalInviteStatus,
        invite_sent_at:
          finalInviteStatus === 'sent' || (alreadyVerified && !deliveryError)
            ? new Date().toISOString()
            : null,
        invite_error: deliveryError ? deliveryError.slice(0, 300) : null,
      },
      prefer: 'return=minimal',
    },
  );

  if (finalInviteStatus === 'send_error') {
    return jsonResponse(502, {
      authorized: true,
      email,
      invite_status: 'send_error',
      error: deliveryError || 'Autorizado, pero falló el envío del correo.',
    });
  }

  return jsonResponse(200, {
    authorized: true,
    email,
    client_name: accessPayload.client_name,
    existing_account: alreadyVerified,
    invite_status: finalInviteStatus,
    delivery_provider: deliveryProvider,
    warning: deliveryError,
  });
}
