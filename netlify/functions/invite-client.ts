import { createClient } from '@supabase/supabase-js';
import {
  buildClientInviteEmail,
  buildExistingClientAccessEmail,
} from './_lib/aureviaEmailTemplates';

/**
 * Netlify Function protegida: POST /.netlify/functions/invite-client
 * - Requiere JWT válido de un superadministrador verificado en `profiles`.
 * - Usa SUPABASE_SERVICE_ROLE_KEY exclusivamente en servidor (nunca en navegador).
 * - Genera enlaces oficiales de invitación de Supabase Auth y envía correo HTML con Resend
 *   (o respaldo nativo de Supabase si RESEND_API_KEY aún no está configurada).
 * - Solo marca `invite_status = 'sent'` cuando el proveedor acepta realmente el envío.
 */
interface InviteRequestBody {
  eventId?: string;
  email?: string;
  clientName?: string;
  resend?: boolean;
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

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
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

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Verificar JWT y rol superadmin del solicitante
  const { data: callerData, error: callerErr } = await adminClient.auth.getUser(bearer);
  if (callerErr || !callerData.user) {
    return jsonResponse(401, { error: 'Token administrativo inválido o expirado.' });
  }

  const { data: profile } = await adminClient
    .from('profiles')
    .select('role')
    .eq('id', callerData.user.id)
    .maybeSingle();

  if (profile?.role !== 'superadmin') {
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

  const { data: ev, error: evErr } = await adminClient
    .from('events')
    .select('id, slug, title')
    .eq('id', eventId)
    .maybeSingle();

  if (evErr || !ev) {
    return jsonResponse(404, { error: 'Celebración no encontrada.' });
  }

  const portalUrl = `${siteUrl}/mi-celebracion/${ev.slug}`;
  const activationRedirect = `${portalUrl}?mode=activate`;

  // 3. Consultar si el usuario ya existe en Supabase Auth
  const { data: usersPage } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const existingUser = (usersPage?.users ?? []).find(
    (u) => !u.is_anonymous && (u.email || '').trim().toLowerCase() === email,
  );
  const alreadyVerified = Boolean(existingUser?.email_confirmed_at);

  // 4. Registrar o actualizar autorización en event_client_access sin duplicar filas
  const initialInviteStatus = alreadyVerified ? 'active' : 'pending_send';
  const { data: existingAccess, error: findAccessErr } = await adminClient
    .from('event_client_access')
    .select('id, client_name, linked_at')
    .eq('event_id', ev.id)
    .ilike('authorized_email', email)
    .maybeSingle();

  if (findAccessErr) {
    return jsonResponse(500, { error: `No se pudo consultar la autorización existente: ${findAccessErr.message}` });
  }

  const accessPayload = {
    user_id: existingUser?.id ?? null,
    authorized_email: email,
    client_name: clientName || existingAccess?.client_name || '',
    status: alreadyVerified ? 'active' : 'pending',
    invite_status: initialInviteStatus,
    invite_error: null,
    granted_by: callerData.user.id,
    granted_at: new Date().toISOString(),
    linked_at: alreadyVerified ? (existingAccess?.linked_at ?? new Date().toISOString()) : null,
    revoked_by: null,
    revoked_at: null,
  };

  const { error: upsertErr } = existingAccess?.id
    ? await adminClient
        .from('event_client_access')
        .update(accessPayload)
        .eq('id', existingAccess.id)
    : await adminClient.from('event_client_access').insert({
        event_id: ev.id,
        ...accessPayload,
      });

  if (upsertErr) {
    return jsonResponse(500, { error: `No se pudo registrar la autorización: ${upsertErr.message}` });
  }

  // 5. Enviar correo real (Resend si está configurado, o inviteUserByEmail nativo de Supabase)
  const resendApiKey = process.env.RESEND_API_KEY;
  const mailFrom = process.env.AUREVIA_MAIL_FROM || 'Aurevia Eventos <no-reply@aureviaeventos.com>';

  let finalInviteStatus: 'sent' | 'active' | 'send_error' = alreadyVerified ? 'active' : 'sent';
  let deliveryError: string | null = null;
  let deliveryProvider = 'none';

  try {
    if (alreadyVerified) {
      if (resendApiKey) {
        const mail = buildExistingClientAccessEmail({
          clientName,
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
      // Generar enlace oficial temporal de invitación de Supabase Auth sin exponer contraseñas
      const { data: linkData, error: linkErr } = await adminClient.auth.admin.generateLink({
        type: 'invite',
        email,
        options: {
          redirectTo: activationRedirect,
          data: clientName ? { full_name: clientName } : undefined,
        },
      });
      if (linkErr || !linkData?.properties?.action_link) {
        throw new Error(linkErr?.message || 'No se pudo generar el enlace seguro de activación.');
      }

      const invitedUserId = linkData.user?.id ?? existingUser?.id ?? null;
      if (invitedUserId) {
        await adminClient
          .from('event_client_access')
          .update({ user_id: invitedUserId })
          .eq('event_id', ev.id)
          .eq('authorized_email', email);
      }

      const mail = buildClientInviteEmail({
        clientName,
        celebrationName: ev.title,
        activationUrl: linkData.properties.action_link,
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
      // Respaldo con el flujo oficial inviteUserByEmail de Supabase Auth (usa SMTP configurado en Supabase)
      const { data: invited, error: inviteErr } = await adminClient.auth.admin.inviteUserByEmail(email, {
        redirectTo: activationRedirect,
        data: clientName ? { full_name: clientName } : undefined,
      });
      if (inviteErr) {
        throw new Error(inviteErr.message);
      }
      if (invited.user?.id) {
        await adminClient
          .from('event_client_access')
          .update({ user_id: invited.user.id })
          .eq('event_id', ev.id)
          .eq('authorized_email', email);
      }
      deliveryProvider = 'supabase_smtp';
      finalInviteStatus = 'sent';
    }
  } catch (err) {
    finalInviteStatus = alreadyVerified ? 'active' : 'send_error';
    deliveryError = err instanceof Error ? err.message : 'El proveedor de correo rechazó el envío.';
  }

  // 6. Actualizar estado honesto en event_client_access
  await adminClient
    .from('event_client_access')
    .update({
      invite_status: finalInviteStatus,
      invite_sent_at: finalInviteStatus === 'sent' || (alreadyVerified && !deliveryError) ? new Date().toISOString() : null,
      invite_error: deliveryError ? deliveryError.slice(0, 300) : null,
    })
    .eq('event_id', ev.id)
    .eq('authorized_email', email);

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
    client_name: clientName,
    existing_account: alreadyVerified,
    invite_status: finalInviteStatus,
    delivery_provider: deliveryProvider,
    warning: deliveryError,
  });
}
