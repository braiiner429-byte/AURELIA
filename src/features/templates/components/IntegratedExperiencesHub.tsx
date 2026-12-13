/**
 * IntegratedExperiencesHub — Adelanto Cinematográfico de Aurevia Social dentro de la Invitación.
 * - Solo se renderiza cuando Aurevia Social está habilitado en la configuración del evento.
 * - No expone publicaciones privadas ni fotografías reales de invitados antes de la activación por QR.
 * - Hereda automáticamente colores, tipografías, monograma y fotografía de la plantilla.
 */
import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight, Camera, Heart, Lock, QrCode, Sparkles } from 'lucide-react';
import { appendReturnTo, sanitizeReturnTo } from '@/lib/demoReturnNavigation';
import { getMediaBySection } from '@/features/public/aurevia-next/media/celebrationMediaLibrary';
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import { SignatureAmbientField, SignatureMonogramCrest } from '@/features/play-v2/components/SignaturePrimitives';
import { resolvePlayV2Theme } from '@/features/play-v2/themeAdapter';
import type { IntegratedNavSection } from '@/features/templates/components/InvitationBottomNav';
import { TemplateOrnament } from '@/features/templates/components/TemplateOrnament';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import type { InvitationConfig, TemplateCategory } from '@/types/template.types';

gsap.registerPlugin(ScrollTrigger);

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

const TEMPLATE_TO_MEDIA_CATEGORY: Record<TemplateCategory, CelebrationCategoryId> = {
  wedding: 'wedding',
  quinceanera: 'quinceanera',
  birthday_vip: 'birthday',
  baby_shower: 'baby_shower',
  graduation: 'graduation',
  corporate: 'corporate',
};

export function IntegratedExperiencesHub({
  slug,
  config,
  socialEnabled,
  isDemoMode = false,
  heroImageUrl,
  guestContext,
  onOpenSocial,
}: IntegratedExperiencesHubProps) {
  const isSocialActive =
    socialEnabled !== undefined ? socialEnabled : Boolean(config.social?.enabled);

  const sectionRef = useRef<HTMLElement | null>(null);
  const phoneRef = useRef<HTMLDivElement | null>(null);
  const floatsRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      if (typeof window === 'undefined') return;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced || !sectionRef.current) return;

      if (phoneRef.current) {
        gsap.fromTo(
          phoneRef.current,
          { opacity: 0, y: 24, scale: 0.96 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.85,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 80%',
              once: true,
            },
          },
        );
      }

      if (floatsRef.current) {
        const cards = floatsRef.current.querySelectorAll<HTMLElement>('[data-social-float]');
        gsap.fromTo(
          cards,
          { opacity: 0, y: 22, scale: 0.92 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.78,
            stagger: 0.12,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 76%',
              once: true,
            },
          },
        );
      }
    },
    { scope: sectionRef, dependencies: [isSocialActive] },
  );

  if (!isSocialActive) return null;

  const theme = resolvePlayV2Theme(config);
  const mediaCategory = config.templateCategory
    ? TEMPLATE_TO_MEDIA_CATEGORY[config.templateCategory]
    : 'wedding';
  const categoryAssets = getMediaBySection('social', mediaCategory);
  const fallbackAssets = getMediaBySection('social');
  const picked = [...categoryAssets, ...fallbackAssets];

  const mainPhoto = heroImageUrl || picked[0]?.webpSrc || '/images/editorial/hero-celebration.jpg';
  const sidePhotoLeft = picked[1]?.webpSrc || mainPhoto;
  const sidePhotoRight = picked[2]?.webpSrc || picked[0]?.webpSrc || mainPhoto;

  const guestName = guestContext?.members?.[0]?.full_name?.trim() || '';
  const tableNum = guestContext?.members?.[0]?.table_number;
  const queryParts: string[] = [];
  if (guestName) queryParts.push(`guest=${encodeURIComponent(guestName)}`);
  if (tableNum) queryParts.push(`table=${encodeURIComponent(`Mesa ${tableNum}`)}`);

  const [searchParams] = useSearchParams();
  const targetSocialSlug = slug || 'boda-valeria-alejandro';
  const rawDemoSocialHref = `/social/${targetSocialSlug}${
    queryParts.length > 0 ? `?${queryParts.join('&')}` : ''
  }`;
  const currentReturnTo = sanitizeReturnTo(searchParams.get('returnTo')) ?? '/#social';
  const demoSocialHref = appendReturnTo(rawDemoSocialHref, currentReturnTo);

  return (
    <section
      ref={sectionRef}
      id="aurevia-integrated-experiences"
      aria-labelledby="aurevia-social-invitation-title"
      className="mx-4 my-12 scroll-mt-24"
    >
      <div
        className="relative isolate overflow-hidden rounded-[32px] border p-6 shadow-xl transition-all duration-500 sm:p-10"
        style={{
          backgroundColor: 'var(--ev-surface)',
          backgroundImage: `radial-gradient(ellipse at top right, color-mix(in srgb, var(--ev-accent) 16%, transparent), transparent 62%)`,
          borderColor: 'color-mix(in srgb, var(--ev-accent) 42%, transparent)',
          color: 'var(--ev-text)',
          fontFamily: theme.fontBody,
        }}
      >
        <SignatureAmbientField accentColor={theme.accentColor} />

        <div className="relative z-10 mx-auto max-w-4xl">
          {/* Cabecera editorial */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.26em]"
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

          <div className="mt-6 flex flex-col items-center gap-7 text-center">
            {/* Narrativa de expectativa */}
            <div className="mx-auto max-w-md">
              <p
                className="text-[11px] font-semibold uppercase tracking-[0.22em]"
                style={{ color: 'var(--ev-accent)' }}
              >
                {config.honorees?.trim() || config.title?.trim() || theme.occasionTag}
              </p>
              <h2
                id="aurevia-social-invitation-title"
                className="mt-2 text-[1.85rem] font-semibold leading-[1.1] sm:text-[2.25rem]"
                style={{
                  color: 'var(--ev-primary)',
                  fontFamily: 'var(--ev-font-heading)',
                }}
              >
                Esta historia también la escribirás tú.
              </h2>

              {config.identity?.ornamentStyle !== 'minimal' && (
                <div className="my-3 flex justify-center">
                  <TemplateOrnament templateId={config.templateId} />
                </div>
              )}

              <p className="mx-auto mt-2.5 max-w-sm text-sm leading-relaxed opacity-90 sm:text-base">
                Una red social creada exclusivamente para nuestra celebración.
              </p>

              <p
                className="mt-2.5 text-sm font-medium italic sm:text-base"
                style={{ color: 'var(--ev-accent)', fontFamily: 'var(--ev-font-heading)' }}
              >
                La descubrirás el día del evento.
              </p>
            </div>

            {/* Composición visual dinámica: celular protagonista + fotografías y reacciones emergiendo */}
            <div ref={floatsRef} className="relative mx-auto flex w-full max-w-[310px] items-center justify-center py-2">
              {/* Fotografía emergente izquierda */}
              <div
                data-social-float
                aria-hidden="true"
                className="absolute left-0 top-6 z-10 w-20 overflow-hidden rounded-2xl border shadow-xl sm:w-24"
                style={{
                  borderColor: 'color-mix(in srgb, var(--ev-accent) 45%, transparent)',
                  transform: 'rotate(-7deg)',
                }}
              >
                <div className="aspect-[3/4]">
                  <img
                    src={sidePhotoLeft}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              {/* Celular protagonista */}
              <div
                ref={phoneRef}
                aria-hidden="true"
                className="relative z-20 w-[184px] overflow-hidden rounded-[28px] border-2 p-1.5 shadow-[0_24px_54px_-18px_rgba(0,0,0,0.45)] sm:w-[200px]"
                style={{
                  backgroundColor: '#141210',
                  borderColor: 'color-mix(in srgb, var(--ev-accent) 65%, transparent)',
                  transform: 'perspective(900px) rotateY(-5deg) rotateX(3deg)',
                }}
              >
                <div className="relative aspect-[9/15] overflow-hidden rounded-[21px] bg-[#211C18]">
                  <img
                    src={mainPhoto}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/40" />

                  {/* Barra superior de historias animadas */}
                  <div className="absolute inset-x-2.5 top-2.5 flex items-center gap-2">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full border-2 bg-black/50 text-[8.5px] font-bold text-[#FAF7F2]"
                      style={{ borderColor: 'var(--ev-accent)' }}
                    >
                      {theme.monogram.slice(0, 3)}
                    </span>
                    <div className="min-w-0 flex-1 text-left">
                      <p className="truncate text-[9.5px] font-semibold text-[#FAF7F2]">
                        Historias en vivo
                      </p>
                      <p className="text-[8px] text-[#FAF7F2]/75">Solo invitados</p>
                    </div>
                  </div>

                  {/* Reacción discreta inferior */}
                  <div className="absolute inset-x-2 bottom-2 flex items-center justify-between rounded-full bg-black/55 px-2.5 py-1 text-[9px] text-[#FAF7F2] backdrop-blur-md">
                    <span className="inline-flex items-center gap-1">
                      <Camera className="h-3 w-3 text-[#DFC69C]" />
                      <span>Comparte tu mirada</span>
                    </span>
                    <Heart className="h-3 w-3 fill-rose-400 text-rose-400" />
                  </div>
                </div>
              </div>

              {/* Fotografía emergente derecha */}
              <div
                data-social-float
                aria-hidden="true"
                className="absolute right-0 bottom-6 z-30 w-20 overflow-hidden rounded-2xl border shadow-xl sm:w-24"
                style={{
                  borderColor: 'color-mix(in srgb, var(--ev-accent) 45%, transparent)',
                  transform: 'rotate(7deg)',
                }}
              >
                <div className="aspect-[3/4]">
                  <img
                    src={sidePhotoRight}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <div className="sr-only">
                <SignatureMonogramCrest monogram={theme.monogram} theme={theme} size="sm" />
              </div>
            </div>

            {/* Acceso operativo exclusivamente mediante QR el día del evento */}
            <div className="w-full max-w-md space-y-4">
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
                    Historias, fotografías espontáneas y dedicatorias en vivo.
                  </p>
                </div>
              </div>

              {/* Opción comercial independiente exclusiva de invitaciones DEMO */}
              {isDemoMode && (
                <div
                  className="border-t pt-4 text-center"
                  style={{ borderColor: 'color-mix(in srgb, var(--ev-accent) 24%, transparent)' }}
                >
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] opacity-70">
                    Modo demostración comercial
                  </p>
                  {onOpenSocial ? (
                    <button
                      type="button"
                      onClick={onOpenSocial}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-5 text-xs font-semibold uppercase tracking-[0.16em] transition hover:-translate-y-0.5"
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
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-5 text-xs font-semibold uppercase tracking-[0.16em] transition hover:-translate-y-0.5"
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
