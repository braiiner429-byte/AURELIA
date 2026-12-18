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
  securityNote: string;
}): string {
  const safeUrl = escapeHtml(params.ctaUrl);
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <title>${escapeHtml(params.headline)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F3EFE7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#202320;-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(params.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F3EFE7;padding:32px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#FAF8F3;border:1px solid #DFD5C3;border-radius:16px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color:#193B32;padding:32px 28px 28px;text-align:center;border-bottom:2px solid #B99A61;">
              <p style="margin:0 0 8px;font-size:12px;line-height:1;color:#B99A61;letter-spacing:0.2em;">&#9670;</p>
              <p style="margin:0;font-family:'Cormorant Garamond',Georgia,'Times New Roman',serif;font-size:26px;font-weight:500;letter-spacing:0.32em;color:#FAF8F3;">AUREVIA</p>
              <p style="margin:8px 0 0;font-size:10px;letter-spacing:0.24em;text-transform:uppercase;color:#D9B66F;">Invitaciones &amp; Experiencias Digitales</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:36px 32px 28px;background-color:#FAF8F3;">
              <p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:#9A7D48;">${escapeHtml(params.eyebrow)}</p>
              <h1 style="margin:0 0 18px;font-family:'Cormorant Garamond',Georgia,'Times New Roman',serif;font-size:28px;line-height:1.22;font-weight:600;color:#193B32;">${escapeHtml(params.headline)}</h1>
              <div style="font-size:15px;line-height:1.68;color:#342D27;">${params.bodyHtml}</div>

              <!-- Primary CTA -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:28px 0 24px;">
                <tr>
                  <td align="center" bgcolor="#193B32" style="border-radius:999px;background-color:#193B32;border:1px solid #B99A61;">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 30px;font-size:12px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#FAF8F3;text-decoration:none;">${escapeHtml(params.ctaLabel)}</a>
                  </td>
                </tr>
              </table>

              <!-- Fallback URL -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #E6DEC9;padding-top:18px;margin-top:6px;">
                <tr>
                  <td style="font-size:12px;line-height:1.6;color:#666057;">
                    Si el bot&oacute;n no funciona, copia y pega este enlace seguro en tu navegador:<br />
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#193B32;word-break:break-all;text-decoration:underline;">${safeUrl}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Security & Footer -->
          <tr>
            <td style="background-color:#F2ECE0;border-top:1px solid #E2D8C5;padding:20px 32px;text-align:center;">
              <p style="margin:0 0 10px;font-size:12px;line-height:1.55;color:#5C564D;">${escapeHtml(params.securityNote)}</p>
              <p style="margin:0;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#9A7D48;">Aurevia &middot; no-reply@aurevia.com.co</p>
              <p style="margin:4px 0 0;font-size:11px;color:#7A7368;">aurevia.com.co &middot; Tu celebraci&oacute;n comienza con una invitaci&oacute;n y termina con recuerdos inolvidables.</p>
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
    subject: 'Aurevia — Tu acceso privado a Mi celebración está listo',
    html: wrapAureviaEmail({
      preheader: `Tu acceso privado a ${params.celebrationName} está listo para activar.`,
      eyebrow: 'Invitación privada · Mi celebración',
      headline: `Tu acceso a ${params.celebrationName} ha sido autorizado`,
      bodyHtml: `
        <p style="margin:0 0 12px;">${greeting}</p>
        <p style="margin:0 0 12px;">El equipo de <strong>Aurevia</strong> ha autorizado tu acceso privado al portal <strong>Mi celebraci&oacute;n</strong> para <strong>${escapeHtml(params.celebrationName)}</strong>.</p>
        <p style="margin:0;">Desde tu espacio privado podr&aacute;s consultar confirmaciones de asistencia, gestionar invitados y revisar las experiencias contratadas. Pulsa el siguiente bot&oacute;n para verificar tu correo y crear tu contrase&ntilde;a personal:</p>
      `,
      ctaLabel: 'Activar mi cuenta',
      ctaUrl: params.activationUrl,
      securityNote:
        'Aviso de seguridad: Aurevia nunca envía contraseñas por correo electrónico. Este enlace es personal y temporal; si no reconoces esta invitación, puedes ignorar este mensaje.',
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
    subject: 'Aurevia — Nueva celebración autorizada en tu cuenta',
    html: wrapAureviaEmail({
      preheader: `Ya tienes acceso a ${params.celebrationName} con tu cuenta de Aurevia.`,
      eyebrow: 'Acceso autorizado · Mi celebración',
      headline: `Acceso activo para ${params.celebrationName}`,
      bodyHtml: `
        <p style="margin:0 0 12px;">${greeting}</p>
        <p style="margin:0 0 12px;">Tu cuenta existente de <strong>Aurevia</strong> ha sido autorizada para administrar <strong>${escapeHtml(params.celebrationName)}</strong> en el portal privado <strong>Mi celebraci&oacute;n</strong>.</p>
        <p style="margin:0;">Puedes ingresar de inmediato con tu correo electr&oacute;nico y la contrase&ntilde;a que ya utilizas.</p>
      `,
      ctaLabel: 'Abrir Mi celebración',
      ctaUrl: params.portalUrl,
      securityNote:
        'Aviso de seguridad: Si olvidaste tu contraseña, puedes restablecerla de forma segura desde la pantalla de inicio de sesión.',
    }),
  };
}
