/**
 * IntegratedExperiencesHub — Adelanto Cinematográfico de Aurevia Social dentro de la Invitación.
 * - Solo se renderiza cuando Aurevia Social está habilitado en la configuración del evento.
 * - No expone publicaciones privadas ni fotografías reales de invitados antes de la activación por QR.
 * - Hereda automáticamente colores, tipografías, monograma y destellos de la plantilla.
 * - Compacto, sin espacios vacíos por ScrollTrigger ni imágenes aleatorias.
 */
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Camera, Heart, Lock, QrCode, Sparkles } from 'lucide-react';
import { appendReturnTo, buildCleanDemoHref, sanitizeReturnTo } from '@/lib/demoReturnNavigation';
import { SignatureAmbientField } from '@/features/play-v2/components/SignaturePrimitives';
import { resolvePlayV2Theme } from '@/features/play-v2/themeAdapter';
import type { IntegratedNavSection } from '@/features/templates/components/InvitationBottomNav';
import { TemplateOrnament } from '@/features/templates/components/TemplateOrnament';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import type { InvitationConfig } from '@/types/template.types';

interface IntegratedExperiencesHubProps {
  slug?: string;
  config: InvitationConfig;
  playEnabled?: boolean;
  socialEnabled?: boolean;
  isLocalEvent?: boolean;
  isDraftPreview?: boolean;
  isDemoMode?: boolean;
  heroImageUrl?: string;
  guestContext?: GuestInvitationContext | null;
  activeSection?: IntegratedNavSection;
  onSelectSection?: (section: IntegratedNavSection) => void;
  onOpenSocial?: () => void;
}

export function IntegratedExperiencesHub({
  slug,
  config,
  socialEnabled,
  isDemoMode = false,
  guestContext,
  onOpenSocial,
}: IntegratedExperiencesHubProps) {
  const [searchParams] = useSearchParams();
  const isSocialActive =
    socialEnabled !== undefined ? socialEnabled : Boolean(config.social?.enabled);

  if (!isSocialActive) return null;

  const theme = resolvePlayV2Theme(config);

  const guestName = guestContext?.members?.[0]?.full_name?.trim() || '';
  const tableNum = guestContext?.members?.[0]?.table_number;
  const queryParts: string[] = [];
  if (guestName) queryParts.push(`guest=${encodeURIComponent(guestName)}`);
  if (tableNum) queryParts.push(`table=${encodeURIComponent(`Mesa ${tableNum}`)}`);

  const targetSocialSlug = slug || 'boda-valeria-alejandro';
  const rawDemoSocialHref = isDemoMode
    ? buildCleanDemoHref(targetSocialSlug, undefined, 'social')
    : `/social/${targetSocialSlug}${queryParts.length > 0 ? `?${queryParts.join('&')}` : ''}`;
  const currentReturnTo = sanitizeReturnTo(searchParams.get('returnTo')) ?? '/#social';
  const demoSocialHref = appendReturnTo(rawDemoSocialHref, currentReturnTo);

  return (
    <section
      id="aurevia-integrated-experiences"
      aria-labelledby="aurevia-social-invitation-title"
      className="mx-4 my-6 scroll-mt-24 sm:my-8"
    >
      <div
        className="relative isolate overflow-hidden rounded-[28px] border p-5 shadow-lg transition-all duration-500 sm:p-7"
        style={{
          backgroundColor: 'var(--ev-surface)',
          backgroundImage: `radial-gradient(ellipse at top right, color-mix(in srgb, var(--ev-accent) 16%, transparent), transparent 62%)`,
          borderColor: 'color-mix(in srgb, var(--ev-accent) 42%, transparent)',
          color: 'var(--ev-text)',
          fontFamily: theme.fontBody,
        }}
      >
        <SignatureAmbientField accentColor={theme.accentColor} />

        <div className="relative z-10 mx-auto max-w-2xl">
          {/* Cabecera editorial */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em]"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--ev-accent) 14%, transparent)',
                border: '1px solid color-mix(in srgb, var(--ev-accent) 36%, transparent)',
                color: 'var(--ev-accent)',
              }}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Aurevia Social
            </span>

            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium opacity-75">
              <Lock className="h-3 w-3" style={{ color: 'var(--ev-accent)' }} aria-hidden="true" />
              Espacio privado del evento
            </span>
          </div>

          <div className="mt-4 flex flex-col items-center gap-4 text-center">
            {/* Narrativa de expectativa compacta */}
            <div className="mx-auto max-w-md">
              <p
                className="text-[10.5px] font-semibold uppercase tracking-[0.22em]"
                style={{ color: 'var(--ev-accent)' }}
              >
                {config.honorees?.trim() || config.title?.trim() || theme.occasionTag}
              </p>
              <h2
                id="aurevia-social-invitation-title"
                className="mt-1.5 text-[1.6rem] font-semibold leading-[1.12] sm:text-[2rem]"
                style={{
                  color: 'var(--ev-primary)',
                  fontFamily: 'var(--ev-font-heading)',
                }}
              >
                Esta historia también la escribirás tú.
              </h2>

              {config.identity?.ornamentStyle !== 'minimal' && (
                <div className="my-2 flex justify-center">
                  <TemplateOrnament templateId={config.templateId} />
                </div>
              )}

              <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed opacity-90">
                Una red social privada creada exclusivamente para nuestra celebración.{' '}
                <span
                  className="font-medium italic"
                  style={{ color: 'var(--ev-accent)', fontFamily: 'var(--ev-font-heading)' }}
                >
                  La descubrirás el día del evento.
                </span>
              </p>
            </div>

            {/* Tres pilares visuales compactos sin reserva vacía ni imágenes aleatorias */}
            <div className="grid w-full max-w-md grid-cols-3 gap-2">
              {[
                { icon: Camera, label: 'Fotos y marcos' },
                { icon: Sparkles, label: 'Historias en vivo' },
                { icon: Heart, label: 'Dedicatorias' },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-2.5 text-center transition-transform duration-300 hover:-translate-y-0.5"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--ev-bg) 50%, var(--ev-surface))',
                    borderColor: 'color-mix(in srgb, var(--ev-accent) 26%, transparent)',
                  }}
                >
                  <Icon className="h-4 w-4" style={{ color: 'var(--ev-accent)' }} aria-hidden="true" />
                  <span className="text-[11px] font-medium leading-tight opacity-90">{label}</span>
                </div>
              ))}
            </div>

            {/* Acceso operativo exclusivamente mediante QR el día del evento */}
            <div className="w-full max-w-md space-y-3">
              <div
                className="inline-flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--ev-bg) 55%, var(--ev-surface))',
                  borderColor: 'color-mix(in srgb, var(--ev-accent) 32%, transparent)',
                }}
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--ev-accent) 16%, transparent)',
                    color: 'var(--ev-accent)',
                  }}
                >
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="text-xs leading-snug">
                  <p className="font-semibold">Disponible mediante código QR en el salón</p>
                  <p className="opacity-75">
                    Escanea el código en tu mesa para compartir fotos, historias y dedicatorias.
                  </p>
                </div>
              </div>

              {/* Opción comercial independiente exclusiva de invitaciones DEMO */}
              {isDemoMode && (
                <div
                  className="border-t pt-3 text-center"
                  style={{ borderColor: 'color-mix(in srgb, var(--ev-accent) 24%, transparent)' }}
                >
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] opacity-70">
                    Modo demostración comercial
                  </p>
                  {onOpenSocial ? (
                    <button
                      type="button"
                      onClick={onOpenSocial}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border px-5 text-xs font-semibold uppercase tracking-[0.16em] transition hover:-translate-y-0.5"
                      style={{
                        backgroundColor: 'var(--ev-primary)',
                        color: theme.primaryButtonTextColor,
                        borderColor: 'var(--ev-accent)',
                      }}
                    >
                      <span>Probar Aurevia Social</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <Link
                      to={demoSocialHref}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border px-5 text-xs font-semibold uppercase tracking-[0.16em] transition hover:-translate-y-0.5"
                      style={{
                        backgroundColor: 'var(--ev-primary)',
                        color: theme.primaryButtonTextColor,
                        borderColor: 'var(--ev-accent)',
                      }}
                    >
                      <span>Probar Aurevia Social</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
