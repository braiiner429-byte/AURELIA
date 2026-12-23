/**
 * DemoEventPortalPage — Portal Unificado de Demostraciones Comerciales Aurevia.
 * - Reutiliza 100% los componentes oficiales actuales:
 *   UniversalInvitationRenderer + AureviaSocialPage + PlayV2GuestPortal.
 * - Muestra exclusivamente las experiencias correspondientes al plan o celebración configurada.
 * - Conserva la categoría seleccionada al regresar a /experiencias.
 * - Entorno estrictamente aislado: nunca toca datos reales ni otorga permisos administrativos.
 */
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { CheckCircle2, X } from 'lucide-react';
import { useDemoRsvp } from './demoRsvp';
import { DemoRsvpHost } from './components/DemoRsvpHost';
import { DescubreAureviaSocialDemo } from './components/DescubreAureviaSocialDemo';
import { AureviaSocialOnboardingPopups } from './components/AureviaSocialOnboardingPopups';
import { BODA_VALERIA_INVITATION_GALLERY, BODA_VALERIA_PHOTOS } from './bodaValeriaMedia';
import { PUBLIC_PLAN_CODES, RESTRUCTURED_PLANS, type PlanCode } from '@/features/commercial/commercialCatalog';
import { DEMO_EVENTS, type DemoSlug } from '@/features/demo/demoEventsData';
import { DemoTopBar } from '@/features/demo/components/DemoTopBar';
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import { PlayV2GuestPortal } from '@/features/play-v2/pages/PlayV2GuestPortal';
import { AureviaSocialPage } from '@/features/social/pages/AureviaSocialPage';
import { createDefaultSocialConfig } from '@/features/social/types';
import { createDefaultPlayV2Config } from '@/features/play-v2/types';
import { UniversalInvitationRenderer, type InvitationPresentation } from '@/features/templates/components/UniversalInvitationRenderer';
import {
  DEMO_SLUG_LIGHT_IDENTITIES,
  EXPERIENCE_PLAN_COVERS,
  type CommercialPlanKey,
} from '@/lib/luxuryLightTheme';
import { useWebVitalsProbe } from '@/features/public/aurevia-next/useWebVitalsProbe';
import { usePageSeo } from '@/lib/seo';
import {
  appendReturnTo,
  buildCleanDemoHref,
  buildPlanReturnHref,
  resolveContextualReturn,
} from '@/lib/demoReturnNavigation';
import { SIGNATURE_DEMO } from './signatureDemo';
import { resolveSignedUrlsForPaths, validateGuestEventAccess } from '@/features/events/api/eventsApi';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import { motionConfigSchema, resolveInvitationConfig, signatureSceneSchema, type InvitationConfig } from '@/types/template.types';
import { SIGNATURE_STYLES } from '@/features/templates/motion/signatureStudioCatalog';
import { MARBLE_PALETTES, type MarblePaletteId } from '@/features/templates/components/marble/marblePalettes';
import {
  pickRandomCollectionOpening,
  type CollectionOpeningId,
} from '@/features/templates/components/openings/openingCatalog';

const DEMO_DEFAULT_OPENING: Record<DemoSlug, CollectionOpeningId> = {
  'boda-valeria-alejandro': 'envelope_seal',
  'marble-signature': 'envelope_seal',
  'xv-isabella': 'silk_motion',
  'cumpleanos-golden-night': 'cinematic_aperture',
  'baby-shower-emma': 'aurora_veil',
  'graduacion-valentina': 'kinetic_editorial',
  'aurevia-business-summit-2027': 'light_sculpture',
};

type DemoExperienceView = 'invitation' | 'social' | 'play';

function focusRsvp() {
  return requestAnimationFrame(() =>
    document.getElementById('aurevia-rsvp-section')?.scrollIntoView({ block: 'start' }));
}

const SLUG_TO_SHOWROOM_CATEGORY: Record<DemoSlug, CelebrationCategoryId> = {
  'boda-valeria-alejandro': 'wedding',
  'marble-signature': 'wedding',
  'xv-isabella': 'quinceanera',
  'cumpleanos-golden-night': 'birthday',
  'baby-shower-emma': 'baby_shower',
  'graduacion-valentina': 'graduation',
  'aurevia-business-summit-2027': 'corporate',
};

const SLUG_TO_SCREEN_ROUTE: Record<DemoSlug, string> = {
  'boda-valeria-alejandro': '/boda/pantalla',
  'marble-signature': '/boda/pantalla',
  'xv-isabella': '/xv/pantalla',
  'cumpleanos-golden-night': '/cumpleanos/pantalla',
  'baby-shower-emma': '/demo/baby-shower-emma/screen',
  'graduacion-valentina': '/graduacion/pantalla',
  'aurevia-business-summit-2027': '/corporativo/pantalla',
};

export function DemoEventPortalPage({
  forcedSlug,
  planCode,
  initialExp,
  presentation,
}: {
  forcedSlug?: DemoSlug;
  planCode?: PlanCode;
  initialExp?: DemoExperienceView;
  presentation?: InvitationPresentation;
} = {}) {
  const { demoSlug = 'boda-valeria-alejandro' } = useParams<{ demoSlug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();

  const resolvedSlug: DemoSlug =
    ((forcedSlug ?? demoSlug) as DemoSlug) in DEMO_EVENTS
      ? ((forcedSlug ?? demoSlug) as DemoSlug)
      : 'boda-valeria-alejandro';

  const def = DEMO_EVENTS[resolvedSlug];
  const urlPlan = searchParams.get('plan');
  const showSignatureMotion = searchParams.get('motion') === 'signature' && !presentation;
  const perfEnabled = import.meta.env.MODE === 'motion-review' && searchParams.get('perf') === '1';
  const vitals = useWebVitalsProbe(perfEnabled);
  const parsedUrlPlan =
    urlPlan === 'essential' || urlPlan === 'memories' || urlPlan === 'experience' || urlPlan === 'signature'
      ? (urlPlan as PlanCode)
      : undefined;
  const effectivePlanCode: PlanCode = planCode ?? parsedUrlPlan ?? def.recommendedPackageCode;
  const planSpec = RESTRUCTURED_PLANS[effectivePlanCode];
  const perms = useMemo(() => {
    const basePerms = planSpec.permissions;
    return {
      ...basePerms,
      rsvp: true,
      tables: false,
      checkIn: false,
    };
  }, [planSpec.permissions]);
  const showroomCategory = SLUG_TO_SHOWROOM_CATEGORY[resolvedSlug];
  const isSignatureDemo = resolvedSlug === SIGNATURE_DEMO.slug && effectivePlanCode === 'experience';

  usePageSeo({
    title: isSignatureDemo ? `${def.headline} · Aurevia Signature Demo`
      : planCode || parsedUrlPlan
      ? `Plan ${planSpec.displayName} · Demostración Aurevia`
      : `${def.headline} · Demostración Aurevia`,
    description: planCode || parsedUrlPlan
      ? planSpec.ogDescription
      : `Explora la demostración oficial de ${def.categoryLabel} con Aurevia.`,
    noindex: Boolean(presentation),
  });

  const requestedView = (searchParams.get('exp') as DemoExperienceView | null) ?? initialExp ?? null;
  const activeView: DemoExperienceView =
    requestedView === 'social' && perms.liveGallery ? 'social'
      : requestedView === 'play' && perms.games ? 'play'
        : 'invitation';
  const shouldFocusRsvp = activeView === 'invitation' && perms.rsvp && hash === '#aurevia-rsvp-section';

  // Garantizar que al entrar a cualquier invitación de ejemplo se muestre desde el inicio (scrollY = 0)
  useLayoutEffect(() => {
    if (shouldFocusRsvp) return;
    const resetTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    resetTop();
    const raf = window.requestAnimationFrame(resetTop);
    return () => window.cancelAnimationFrame(raf);
  }, [resolvedSlug, activeView, shouldFocusRsvp]);

  useEffect(() => {
    if (!shouldFocusRsvp) return;
    const frame = focusRsvp();
    return () => cancelAnimationFrame(frame);
  }, [shouldFocusRsvp]);

  // Acreditación de invitado de ejemplo (RSVP + Pase QR cuando el plan incluye Aurevia Guest)
  const rsvpScope = `${presentation ? 'codex' : 'commercial'}:${resolvedSlug}:${effectivePlanCode}`;
  const answer = useDemoRsvp(rsvpScope);
  const [qrPassModalOpen, setQrPassModalOpen] = useState(false);
  const [dismissedIntros, setDismissedIntros] = useState<Record<string, boolean>>({});
  const [socialDemoMode, setSocialDemoMode] = useState<'guided' | 'full'>('guided');
  const [socialInitialTab, setSocialInitialTab] = useState<'inicio' | 'galeria' | 'camara' | 'mensajes' | undefined>(undefined);
  const [marblePaletteId, setMarblePaletteId] = useState<MarblePaletteId>('marble_champagne');

  useEffect(() => {
    setSocialDemoMode('guided');
  }, [resolvedSlug]);
  const isMarbleDemo = resolvedSlug === 'marble-signature';
  const activeMarblePalette = useMemo(
    () => MARBLE_PALETTES.find((p) => p.id === marblePaletteId) ?? MARBLE_PALETTES[0],
    [marblePaletteId],
  );
  const confirmedGuest = useMemo(() => answer && { ...answer, table: def.exampleGuest.tableNumber ?? 4 }, [answer, def.exampleGuest.tableNumber]);
  const [passQrUrl, setPassQrUrl] = useState('');
  const [liveDemoOverride, setLiveDemoOverride] = useState<{
    config: InvitationConfig;
    signedUrls: Record<string, string>;
  } | null>(null);

  // Sincroniza la demo oficial "boda-valeria-alejandro" con su registro editable en Supabase si existe publicado
  useEffect(() => {
    if (resolvedSlug !== 'boda-valeria-alejandro') {
      setLiveDemoOverride(null);
      return;
    }
    let cancelled = false;
    void validateGuestEventAccess('boda-valeria-alejandro')
      .then(async (access) => {
        if (cancelled || !access || !access.access_granted) return;
        const resolved = resolveInvitationConfig(access, access.published_config);
        const paths = [
          resolved.heroPhotoPath,
          resolved.logoPath,
          resolved.audio?.customTrackPath,
          ...resolved.galleryPhotos.map((g) => g.storagePath),
        ];
        const urls = await resolveSignedUrlsForPaths(paths).catch(() => ({}));
        if (!cancelled) {
          setLiveDemoOverride({ config: resolved, signedUrls: urls });
        }
      })
      .catch(() => {
        // Fallback silencioso a datos locales de la demo
      });
    return () => {
      cancelled = true;
    };
  }, [resolvedSlug]);

  useEffect(() => {
    setQrPassModalOpen(false);
  }, [def.exampleGuest.members, def.exampleGuest.tableNumber, resolvedSlug, effectivePlanCode]);

  useEffect(() => {
    if (!confirmedGuest || confirmedGuest.decision !== 'confirmed' || !perms.tables) {
      setPassQrUrl('');
      return;
    }
    const payload = `AUREVIA-DEMO:${resolvedSlug}:${def.exampleGuest.passCode}:MESA-${confirmedGuest.table}`;
    void QRCode.toDataURL(payload, {
      width: 360,
      margin: 2,
      color: { dark: '#14261F', light: '#FAF8F3' },
    }).then(setPassQrUrl);
  }, [confirmedGuest, def.exampleGuest.passCode, perms.tables, resolvedSlug]);

  const selectExperienceView = (next: DemoExperienceView) => {
    navigate(buildCleanDemoHref(resolvedSlug, effectivePlanCode, next), { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Apertura explícita por URL (?opening=...) o apertura configurada por cada plantilla
  const requestedOpening = searchParams.get('opening');
  const explicitUrlOpening = useMemo(
    () =>
      requestedOpening && requestedOpening !== 'none'
        ? pickRandomCollectionOpening(requestedOpening)
        : null,
    [requestedOpening],
  );

  // Configuración sincronizada estrictamente con los permisos reales del plan e identidad Luxury Light
  const effectiveConfig: InvitationConfig = useMemo(() => {
    const isBodaValeria = resolvedSlug === 'boda-valeria-alejandro';
    const isLiveSyncedDemo = Boolean(
      isBodaValeria && liveDemoOverride?.config,
    );
    const base = isLiveSyncedDemo ? liveDemoOverride!.config : def.config;
    const socialEnabled = perms.liveGallery;
    const playEnabled = perms.games;
    const lightIdentity = DEMO_SLUG_LIGHT_IDENTITIES[resolvedSlug];
    const planKey: CommercialPlanKey = effectivePlanCode;
    const planCover = EXPERIENCE_PLAN_COVERS[showroomCategory]?.[planKey]?.src;

    const baseIntroType = base.motion?.introType;
    const configuredIntroType =
      requestedOpening === 'none'
        ? 'none'
        : explicitUrlOpening
          ? explicitUrlOpening.id
          : baseIntroType && baseIntroType !== 'none'
            ? baseIntroType
            : DEMO_DEFAULT_OPENING[resolvedSlug];

    const config: InvitationConfig = {
      ...base,
      ...(isBodaValeria && {
        monogram: 'V & A',
        heroPhotoPath: BODA_VALERIA_PHOTOS['01'].src,
        galleryPhotos: BODA_VALERIA_INVITATION_GALLERY,
      }),
      sections: base.sections.map((section) =>
        section.id === 'rsvp' ? { ...section, enabled: perms.rsvp } : section,
      ),
      heroPhotoPath: isBodaValeria
        ? BODA_VALERIA_PHOTOS['01'].src
        : isLiveSyncedDemo || isMarbleDemo
          ? base.heroPhotoPath
          : (planCover ?? base.heroPhotoPath),
      ...(!isBodaValeria &&
        !isLiveSyncedDemo &&
        isSignatureDemo && {
          galleryPhotos: [
            { id: 'signature-ceremonia', storagePath: '/images/editorial/wedding-moment-1.webp', caption: 'La ceremonia' },
            { id: 'signature-baile', storagePath: '/images/editorial/wedding-moment-2.webp', caption: 'El primer baile' },
          ],
          audio: base.audio && { ...base.audio, enabled: true, customTrackPath: SIGNATURE_DEMO.audio, volume: 0.3 },
        }),
      ...(isBodaValeria &&
        isSignatureDemo && {
          audio: base.audio && { ...base.audio, enabled: true, customTrackPath: SIGNATURE_DEMO.audio, volume: 0.3 },
        }),
      theme: isLiveSyncedDemo
        ? base.theme
        : isMarbleDemo
        ? {
            ...base.theme,
            primaryColor: activeMarblePalette.theme.primaryColor,
            secondaryColor: activeMarblePalette.theme.secondaryColor,
            accentColor: activeMarblePalette.theme.accentColor,
            backgroundColor: activeMarblePalette.theme.backgroundColor,
            surfaceColor: activeMarblePalette.theme.surfaceColor,
            textColor: activeMarblePalette.theme.textColor,
          }
        : {
            ...base.theme,
            primaryColor: lightIdentity.ink,
            secondaryColor: lightIdentity.softAccent,
            accentColor: lightIdentity.gold,
            backgroundColor: lightIdentity.bg,
            surfaceColor: lightIdentity.surface,
            textColor: lightIdentity.ink,
          },
      social: {
        ...(base.social ?? createDefaultSocialConfig({ enabled: socialEnabled })),
        enabled: socialEnabled,
        liveProjectionEnabled: perms.bigScreen,
      },
      photoLive: base.photoLive
        ? { ...base.photoLive, enabled: socialEnabled }
        : undefined,
      playV2: {
        ...(base.playV2 ??
          createDefaultPlayV2Config(
            def.coupleOrHonoree,
            base.title || def.headline,
            { enabled: playEnabled },
          )),
        enabled: playEnabled,
      },
    };
    if (showSignatureMotion) {
      const style = SIGNATURE_STYLES.find((item) => item.category === config.templateCategory) ?? SIGNATURE_STYLES[0];
      config.motion = motionConfigSchema.parse({ ...config.motion, signatureScene: signatureSceneSchema.parse(style) });
    } else if (!presentation) {
      config.motion = motionConfigSchema.parse({
        ...(config.motion ?? {}),
        introType: configuredIntroType,
        introFirstVisitOnly: false,
        ...(explicitUrlOpening ? { introDurationMs: explicitUrlOpening.defaultDurationMs } : {}),
      });
    }
    return presentation?.configure(config, base) ?? config;
  }, [
    activeMarblePalette,
    presentation,
    showSignatureMotion,
    def.config,
    def.coupleOrHonoree,
    def.headline,
    effectivePlanCode,
    explicitUrlOpening,
    isMarbleDemo,
    isSignatureDemo,
    liveDemoOverride,
    perms.bigScreen,
    perms.games,
    perms.liveGallery,
    perms.rsvp,
    requestedOpening,
    resolvedSlug,
    showroomCategory,
  ]);

  const syntheticGuestContext: GuestInvitationContext | null = useMemo(() => {
    if (!confirmedGuest) return null;
    return {
      event_id: `demo-${resolvedSlug}`,
      rsvp_deadline: null,
      deadline_passed: false,
      table_welcome_note: `¡Bienvenido a ${def.coupleOrHonoree}!`,
      group: {
        id: 'demo-group-1',
        group_name: def.exampleGuest.groupName,
        group_type: 'family',
        category_label: 'Invitado Acreditado',
        authorized_quota: def.exampleGuest.authorizedQuota,
      },
      members: [
        {
          id: 'demo-member-1',
          full_name: confirmedGuest.name,
          role_in_group: 'primary',
          is_minor: false,
          attendance_status: confirmedGuest.decision,
          dietary_notes: '',
          table_number: perms.tables ? confirmedGuest.table : null,
          table_name: perms.tables ? `Mesa ${confirmedGuest.table}` : null,
          seat_note: '',
        },
      ],
      rsvp: {
        overall_status: confirmedGuest.decision,
        confirmed_count: confirmedGuest.decision === 'confirmed' ? 1 + confirmedGuest.companions.length : 0,
        dietary_summary: '',
        guest_message: '',
        data_consent_accepted: true,
        updated_at: confirmedGuest.submitted_at,
      },
    };
  }, [confirmedGuest, def.coupleOrHonoree, def.exampleGuest, perms.tables, resolvedSlug]);

  const fallbackReturnHref = buildPlanReturnHref(showroomCategory, effectivePlanCode);
  const resolvedReturn = resolveContextualReturn(searchParams, fallbackReturnHref);

  // Canonicaliza automáticamente cualquier enlace antiguo `/demo/...` o con `?plan=`/`?exp=`/`?returnTo=`
  // a su ruta limpia en raíz (`/boda`, `/boda/recuerda/social`, etc.) conservando el regreso en sessionStorage.
  useEffect(() => {
    if (presentation || requestedOpening || showSignatureMotion || perfEnabled) return;
    const cleanPath = buildCleanDemoHref(resolvedSlug, effectivePlanCode, activeView);
    const hasLegacyPrefix = pathname.startsWith('/demo/');
    const hasNoisyParams =
      search.includes('plan=') || search.includes('exp=') || search.includes('returnTo=');
    if ((hasLegacyPrefix || hasNoisyParams) && (pathname !== cleanPath || search.length > 0)) {
      navigate(`${cleanPath}${hash}`, { replace: true });
    }
  }, [
    presentation,
    requestedOpening,
    showSignatureMotion,
    perfEnabled,
    resolvedSlug,
    effectivePlanCode,
    activeView,
    pathname,
    search,
    hash,
    navigate,
  ]);
  const rawScreenHref =
    isSignatureDemo ? SIGNATURE_DEMO.live
    : planCode === 'signature'
      ? '/cumpleanos/pantalla'
      : SLUG_TO_SCREEN_ROUTE[resolvedSlug];
  const screenHref = appendReturnTo(rawScreenHref, resolvedReturn.href);

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      {perfEnabled && <output aria-label="Rendimiento de la demostración" className="fixed bottom-20 left-2 z-50 rounded bg-black/90 px-2 py-1 text-xs text-white">
        LCP {vitals.lcpMs ?? "—"} ms · CLS {vitals.cls} · Latencia {vitals.inpMs ?? "—"} ms
      </output>}
      <DemoTopBar
        returnHref={resolvedReturn.href}
        returnLabel={resolvedReturn.label}
        returnDocumentNav={resolvedReturn.requiresDocumentNavigation}
        celebrationName={def.coupleOrHonoree}
        planName={planSpec.displayName}
        signature={isSignatureDemo}
        activeView={activeView}
        onSelectView={selectExperienceView}
        showRsvp={perms.rsvp}
        onOpenRsvp={() => {
          if (activeView !== 'invitation') selectExperienceView('invitation');
          focusRsvp();
        }}
        showSocial={perms.liveGallery}
        showPlay={perms.games}
        showBigScreen={perms.bigScreen}
        screenHref={screenHref}
        tableNumber={confirmedGuest?.decision === 'confirmed' && perms.tables ? confirmedGuest.table : null}
        onOpenQrPass={() => setQrPassModalOpen(true)}
      />

      {/* Franja editorial de alcance real de los 3 planes vigentes (Invita / Recuerda / Celebra) */}
      {activeView === 'invitation' && !presentation && (
        <div
          aria-label="Alcance del plan demostrado"
          className="border-b border-[#E5D6C3] bg-[#FAF7F2] px-3 py-2 text-[#4B3D33] sm:px-6"
        >
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-[#342D27] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FAF7F2]">
                Plan {planSpec.displayName}
              </span>
              <span className="font-semibold text-[#342D27]">
                {effectivePlanCode === 'essential'
                  ? 'Invitación digital + Confirmación de asistencia + Mi Celebración (sin Social, Play, Live ni Film)'
                  : effectivePlanCode === 'memories'
                    ? 'Invitación + Confirmación + Aurevia Social con QR en mesas + Entrega de fotos postevento (sin Play, Live ni Film)'
                    : 'Invitación + Aurevia Social + Aurevia Play (4 juegos) + Aurevia Live en tiempo real + Entrega de fotos + Aurevia Film postevento'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {PUBLIC_PLAN_CODES.map((code) => {
                const active = effectivePlanCode === code;
                const label = RESTRUCTURED_PLANS[code].displayName;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      navigate(buildCleanDemoHref(resolvedSlug, code, 'invitation'), { replace: true });
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider transition ${
                      active
                        ? 'bg-[#876637] text-[#FFFDFA]'
                        : 'border border-[#D9C8B3] bg-[#FFFDFA] text-[#57483D] hover:border-[#876637]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}

              {perms.bigScreen && (
                <a
                  href={screenHref}
                  className="rounded-full border border-[#D9C8B3] bg-[#FFFDFA] px-2.5 py-0.5 text-[10px] font-semibold text-[#6B4E23] hover:border-[#876637]"
                >
                  Aurevia Live 16:9
                </a>
              )}
            </div>
          </div>

          {(effectivePlanCode === 'experience' || effectivePlanCode === 'signature') && (
            <div className="mx-auto mt-2 max-w-5xl rounded-lg border border-[#D9C8B3] bg-[#FFFDFA] px-3 py-1.5 text-[11px] text-[#4B3D33]">
              <strong className="text-[#6B4E23]">Aurevia Film incluido en Celebra:</strong>{' '}
              después de la celebración, recibe un video personalizado elaborado con las fotografías y momentos compartidos por tus invitados, para volver a vivir y compartir ese día especial.
            </div>
          )}

          {isMarbleDemo && (
            <div className="mx-auto mt-2 flex max-w-5xl flex-wrap items-center gap-1.5 border-t border-[#E5D6C3]/70 pt-2 text-[10px]">
              <span className="font-bold uppercase tracking-[0.18em] text-[#7E6B5D]">
                Colección Marble:
              </span>
              {MARBLE_PALETTES.map((palette) => {
                const selected = palette.id === marblePaletteId;
                return (
                  <button
                    key={palette.id}
                    type="button"
                    onClick={() => setMarblePaletteId(palette.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold transition ${
                      selected
                        ? 'border-[#876637] bg-[#342D27] text-[#FAF7F2]'
                        : 'border-[#D9C8B3] bg-[#FFFDFA] text-[#57483D] hover:border-[#876637]'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ background: palette.swatch }}
                    />
                    {palette.label.replace(/^Marble\s+/i, '')}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {perms.rsvp && !presentation && <DemoRsvpHost scope={rsvpScope} />}

      {/* 1. VISTA OFICIAL DE INVITACIÓN DIGITAL */}
      {activeView === 'invitation' && (
        <div style={{ backgroundColor: effectiveConfig.theme.backgroundColor }}>
          <UniversalInvitationRenderer
            key={`${resolvedSlug}-${effectivePlanCode}`}
            config={effectiveConfig}
            presentation={presentation}
            signedUrls={{
  ...(isSignatureDemo ? { [SIGNATURE_DEMO.audio]: SIGNATURE_DEMO.audio } : {}),
  ...(liveDemoOverride?.signedUrls ?? {}),
}}
            slug={resolvedSlug}
            playVisibilitySource="demo"
            playEnabledOverride={Boolean(effectiveConfig.playV2?.enabled && !effectiveConfig.playV2.standaloneMode)}
            playStatus={isSignatureDemo ? { enabled: true, state: 'available', startsAt: '', closesAt: null } : undefined}
            onStartPlay={isSignatureDemo ? async () => SIGNATURE_DEMO.play : undefined}
            guestContext={syntheticGuestContext}
            isDraftPreview={false}
            onOpenSocial={
              perms.liveGallery ? () => selectExperienceView('social') : undefined
            }
            demoRsvpScope={rsvpScope}
            skipIntro={Boolean(dismissedIntros[resolvedSlug])}
            onIntroDismissed={() => {
              setDismissedIntros((prev) =>
                prev[resolvedSlug] ? prev : { ...prev, [resolvedSlug]: true },
              );
              if (shouldFocusRsvp) focusRsvp();
            }}
          />
        </div>
      )}

      {perms.rsvp && presentation && activeView === 'invitation' && (
        <div className="relative pb-20"><DemoRsvpHost scope={rsvpScope} /></div>
      )}

      {/* 2. VISTA OFICIAL DE AUREVIA SOCIAL (Experiencia guiada "Descubre Aurevia Social" en todos los demos + modo completo) */}
      {activeView === 'social' && perms.liveGallery && (
        <div>
          {resolvedSlug === 'boda-valeria-alejandro' && (
            <div className="border-b border-[#C5A568]/35 bg-[#F7F1E5] px-3 py-2.5">
              <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-[#193B32]">
                  <span className="h-2 w-2 rounded-full bg-[#C5A568]" aria-hidden="true" />
                  <span>Red social privada · Invitados de {def.coupleOrHonoree}</span>
                </div>

                <div
                  role="tablist"
                  aria-label="Modo de demostración Aurevia Social"
                  className="inline-flex items-center gap-1 rounded-full border border-[#C5A568]/45 bg-[#FFFFFF] p-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={socialDemoMode === 'guided'}
                    onClick={() => setSocialDemoMode('guided')}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      socialDemoMode === 'guided'
                        ? 'bg-[#193B32] text-[#FFFFFF] shadow-sm'
                        : 'text-[#193B32]/80 hover:bg-[#E6EEE8]'
                    }`}
                  >
                    Recorrido guiado
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={socialDemoMode === 'full'}
                    onClick={() => setSocialDemoMode('full')}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      socialDemoMode === 'full'
                        ? 'bg-[#193B32] text-[#FFFFFF] shadow-sm'
                        : 'text-[#193B32]/80 hover:bg-[#E6EEE8]'
                    }`}
                  >
                    Probar red social en vivo
                  </button>
                </div>
              </div>
            </div>
          )}

          {socialDemoMode === 'guided' ? (
            <DescubreAureviaSocialDemo
              key={resolvedSlug}
              weddingEdition={resolvedSlug === 'boda-valeria-alejandro'}
              coupleTitle={effectiveConfig.title || def.coupleOrHonoree}
              monogram={effectiveConfig.monogram || 'A'}
              eventCategoryLabel={def.categoryLabel}
              photos={[
                ...(effectiveConfig.heroPhotoPath
                  ? [
                      {
                        src:
                          liveDemoOverride?.signedUrls?.[effectiveConfig.heroPhotoPath] ||
                          effectiveConfig.heroPhotoPath,
                        label: effectiveConfig.title || def.coupleOrHonoree,
                      },
                    ]
                  : []),
                ...(effectiveConfig.galleryPhotos ?? []).map((p, i) => ({
                  src: liveDemoOverride?.signedUrls?.[p.storagePath] || p.storagePath,
                  label: p.caption || `Recuerdo ${i + 1}`,
                })),
              ]}
              theme={{
                backgroundColor: effectiveConfig.theme.backgroundColor,
                primaryColor: effectiveConfig.theme.primaryColor,
                accentColor: effectiveConfig.theme.accentColor,
                textColor: effectiveConfig.theme.textColor,
              }}
              discoverHref={resolvedReturn.href}
              onSkipToFullSocial={() => setSocialDemoMode('full')}
              onExitToInvitation={() => {
                setSocialDemoMode('guided');
                selectExperienceView('invitation');
              }}
            />
          ) : (
            <div>
              {resolvedSlug !== 'boda-valeria-alejandro' && (
                <div className="border-b border-[#E5D8C5] bg-[#FAF7F2] px-4 py-2 text-center">
                  <button
                    type="button"
                    onClick={() => setSocialDemoMode('guided')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A059] bg-white px-3.5 py-1 text-xs font-semibold text-[#6B4E23] shadow-sm transition hover:bg-[#14261F] hover:text-[#FAF7F2]"
                  >
                    Volver al recorrido guiado · Descubre Aurevia Social
                  </button>
                </div>
              )}
              <AureviaSocialPage
                slugOverride={resolvedSlug}
                initialTab={socialInitialTab}
                embeddedInDemo
                demoPaletteOverride={resolvedSlug === 'boda-valeria-alejandro'}
              />
            </div>
          )}
        </div>
      )}

      {/* Ventanas emergentes explicativas de Aurevia Social exclusivamente en la demo Valeria & Alejandro */}
      {resolvedSlug === 'boda-valeria-alejandro' &&
        perms.liveGallery &&
        !presentation &&
        ((activeView === 'invitation' && (Boolean(dismissedIntros[resolvedSlug]) || requestedOpening === 'none')) ||
          activeView === 'social') && (
          <AureviaSocialOnboardingPopups
            context={activeView === 'invitation' ? 'invitation' : 'social'}
            onExploreSocial={(targetTab) => {
              if (targetTab) {
                setSocialInitialTab(targetTab);
                setSocialDemoMode('full');
              } else {
                setSocialDemoMode('guided');
              }
              if (activeView !== 'social') {
                selectExperienceView('social');
              }
            }}
          />
        )}

      {/* 3. VISTA OFICIAL DE AUREVIA PLAY V2 */}
      {activeView === 'play' && perms.games && (
        <PlayV2GuestPortal slugOverride={resolvedSlug} embeddedInDemo />
      )}

      {/* MODAL DE PASE QR Y MESA ASIGNADA */}
      {qrPassModalOpen && confirmedGuest && perms.tables && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setQrPassModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-champagne/45 bg-[#FAF8F3] p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.22em] text-emeraldDeep">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Asistencia Confirmada
              </span>
              <button
                type="button"
                onClick={() => setQrPassModalOpen(false)}
                className="rounded-full p-1 text-graphite-muted hover:text-emeraldDeep"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h3 className="mt-3 font-serif text-3xl font-semibold text-emeraldDeep">
              {confirmedGuest.name}
            </h3>
            <p className="mt-0.5 text-xs font-semibold uppercase tracking-[0.2em] text-champagne-dark">
              Mesa #{confirmedGuest.table} · {def.coupleOrHonoree}
            </p>

            {passQrUrl && (
              <img
                src={passQrUrl}
                alt="Pase QR de ingreso"
                className="mx-auto my-4 h-44 w-44 rounded-2xl border border-champagne/45 bg-white p-2 shadow-sm"
              />
            )}

            <p className="text-[11px] text-graphite-muted">
              Presenta este código QR en la recepción para un ingreso ágil sin filas.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
