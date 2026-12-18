function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapAureviaEmail(params: {
  preheader: string;
  eyebrow: string;
  headline: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  footnote: string;
}): string {
  const safeUrl = escapeHtml(params.ctaUrl);
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(params.headline)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F5F0E6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#292522;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(params.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F5F0E6;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFDFA;border:1px solid #E5D8C5;border-radius:20px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color:#1E1B18;padding:28px 32px;text-align:center;border-bottom:2px solid #C5A572;">
              <div style="display:inline-block;width:42px;height:42px;line-height:42px;border-radius:12px;border:1px solid #C5A572;color:#FAF7F2;font-family:Georgia,'Times New Roman',serif;font-size:20px;letter-spacing:0.06em;">A</div>
              <p style="margin:12px 0 2px;font-family:Georgia,'Times New Roman',serif;font-size:20px;letter-spacing:0.28em;color:#FAF7F2;">AUREVIA</p>
              <p style="margin:0;font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#C5A572;">Eventos · Portal Privado</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:32px 30px 26px;">
              <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#9A7842;">${escapeHtml(params.eyebrow)}</p>
              <h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;font-weight:600;color:#1E1B18;">${escapeHtml(params.headline)}</h1>
              <div style="font-size:14px;line-height:1.65;color:#4A423A;">${params.bodyHtml}</div>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:26px 0 22px;">
                <tr>
                  <td align="center" style="border-radius:999px;background-color:#1E1B18;border:1px solid #C5A572;">
                    <a href="${safeUrl}" target="_blank" style="display:inline-block;padding:14px 28px;font-size:13px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#FAF7F2;text-decoration:none;">${escapeHtml(params.ctaLabel)}</a>
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:12px;line-height:1.55;color:#716457;">
                Si el botón no funciona, copia y pega este enlace seguro en tu navegador:<br/>
                <a href="${safeUrl}" style="color:#876637;word-break:break-all;">${safeUrl}</a>
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#FAF7F2;border-top:1px solid #EAE0CF;padding:18px 30px;text-align:center;">
              <p style="margin:0;font-size:11px;line-height:1.5;color:#716457;">${escapeHtml(params.footnote)}</p>
              <p style="margin:6px 0 0;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#9A7842;">Aurevia Eventos · Experiencias Digitales para Celebraciones</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildClientInviteEmail(params: {
  clientName: string;
  celebrationName: string;
  activationUrl: string;
}): { subject: string; html: string } {
  const greeting = params.clientName.trim() ? `Hola ${escapeHtml(params.clientName.trim())},` : 'Hola,';
  return {
    subject: 'Aurevia Eventos — Tu acceso privado ha sido autorizado.',
    html: wrapAureviaEmail({
      preheader: `Tu acceso privado a ${params.celebrationName} está listo para activar.`,
      eyebrow: 'Invitación privada · Mi celebración',
      headline: `Tu acceso a ${params.celebrationName} ha sido autorizado`,
      bodyHtml: `
        <p style="margin:0 0 12px;">${greeting}</p>
        <p style="margin:0 0 12px;">El equipo de <strong>Aurevia Eventos</strong> ha autorizado tu acceso privado al portal <strong>Mi celebración</strong> para <strong>${escapeHtml(params.celebrationName)}</strong>.</p>
        <p style="margin:0;">Desde tu espacio privado podrás consultar confirmaciones de asistencia, registrar invitados manualmente, organizar tus mesas y gestionar las experiencias contratadas. Pulsa el siguiente botón para verificar tu correo y crear tu contraseña personal:</p>
      `,
      ctaLabel: 'Activar mi cuenta',
      ctaUrl: params.activationUrl,
      footnote: 'Por tu seguridad, Aurevia nunca envía contraseñas por correo electrónico. Este enlace es personal y temporal.',
    }),
  };
}

export function buildExistingClientAccessEmail(params: {
  clientName: string;
  celebrationName: string;
  portalUrl: string;
}): { subject: string; html: string } {
  const greeting = params.clientName.trim() ? `Hola ${escapeHtml(params.clientName.trim())},` : 'Hola,';
  return {
    subject: 'Aurevia Eventos — Tu acceso privado ha sido autorizado.',
    html: wrapAureviaEmail({
      preheader: `Ya tienes acceso a ${params.celebrationName} con tu cuenta de Aurevia.`,
      eyebrow: 'Nueva celebración autorizada',
      headline: `Acceso activo para ${params.celebrationName}`,
      bodyHtml: `
        <p style="margin:0 0 12px;">${greeting}</p>
        <p style="margin:0 0 12px;">Tu cuenta existente de <strong>Aurevia Eventos</strong> ha sido autorizada para administrar <strong>${escapeHtml(params.celebrationName)}</strong> en el portal privado <strong>Mi celebración</strong>.</p>
        <p style="margin:0;">Puedes ingresar de inmediato con tu correo electrónico y la contraseña que ya utilizas.</p>
      `,
      ctaLabel: 'Abrir Mi celebración',
      ctaUrl: params.portalUrl,
      footnote: 'Si olvidaste tu contraseña, podrás restablecerla directamente desde la pantalla de inicio de sesión.',
    }),
  };
}
