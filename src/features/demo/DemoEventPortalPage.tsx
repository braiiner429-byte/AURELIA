/**
 * DemoEventPortalPage — Portal Unificado de Demostraciones Comerciales Aurevia.
 * - Reutiliza 100% los componentes oficiales actuales:
 *   UniversalInvitationRenderer + AureviaSocialPage + PlayV2GuestPortal.
 * - Muestra exclusivamente las experiencias correspondientes al plan o celebración configurada.
 * - Conserva la categoría seleccionada al regresar a /experiencias.
 * - Entorno estrictamente aislado: nunca toca datos reales ni otorga permisos administrativos.
 */
import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { CheckCircle2, X } from 'lucide-react';
import { useDemoRsvp } from './demoRsvp';
import { DemoRsvpHost } from './components/DemoRsvpHost';
import { RESTRUCTURED_PLANS, type PlanCode } from '@/features/commercial/commercialCatalog';
import { DEMO_EVENTS, type DemoSlug } from '@/features/demo/demoEventsData';
import { DemoTopBar } from '@/features/demo/components/DemoTopBar';
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import { PlayV2GuestPortal } from '@/features/play-v2/pages/PlayV2GuestPortal';
import { AureviaSocialPage } from '@/features/social/pages/AureviaSocialPage';
import { createDefaultSocialConfig } from '@/features/social/types';
import { createDefaultPlayV2Config } from '@/features/play-v2/types';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import {
  DEMO_SLUG_LIGHT_IDENTITIES,
  EXPERIENCE_PLAN_COVERS,
  type CommercialPlanKey,
} from '@/lib/luxuryLightTheme';
import { usePageSeo } from '@/lib/seo';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import type { InvitationConfig } from '@/types/template.types';

type DemoExperienceView = 'invitation' | 'social' | 'play';

const SLUG_TO_SHOWROOM_CATEGORY: Record<DemoSlug, CelebrationCategoryId> = {
  'boda-valeria-alejandro': 'wedding',
  'xv-isabella': 'quinceanera',
  'cumpleanos-golden-night': 'birthday',
  'baby-shower-emma': 'baby_shower',
  'graduacion-valentina': 'graduation',
  'aurevia-business-summit-2027': 'corporate',
};

const SLUG_TO_SCREEN_ROUTE: Record<DemoSlug, string> = {
  'boda-valeria-alejandro': '/boda/pantalla',
  'xv-isabella': '/xv/pantalla',
  'cumpleanos-golden-night': '/cumpleanos/pantalla',
  'baby-shower-emma': '/demo/baby-shower-emma/screen',
  'graduacion-valentina': '/demo/graduacion/pantalla',
  'aurevia-business-summit-2027': '/demo/corporativo/pantalla',
};

export function DemoEventPortalPage({
  forcedSlug,
  planCode,
}: {
  forcedSlug?: DemoSlug;
  planCode?: PlanCode;
} = {}) {
  const { demoSlug = 'boda-valeria-alejandro' } = useParams<{ demoSlug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const resolvedSlug: DemoSlug =
    ((forcedSlug ?? demoSlug) as DemoSlug) in DEMO_EVENTS
      ? ((forcedSlug ?? demoSlug) as DemoSlug)
      : 'boda-valeria-alejandro';

  const def = DEMO_EVENTS[resolvedSlug];
  const urlPlan = searchParams.get('plan');
  const parsedUrlPlan =
    urlPlan === 'essential' || urlPlan === 'memories' || urlPlan === 'experience' || urlPlan === 'signature'
      ? (urlPlan as PlanCode)
      : undefined;
  const effectivePlanCode: PlanCode = planCode ?? parsedUrlPlan ?? def.recommendedPackageCode;
  const planSpec = RESTRUCTURED_PLANS[effectivePlanCode];
  const perms = useMemo(() => {
    if (effectivePlanCode === 'essential') {
      return {
        ...planSpec.permissions,
        rsvp: true,
        photoBooth: false,
        liveGallery: false,
        guestbook: false,
        tables: false,
        checkIn: false,
        games: false,
        bigScreen: false,
      };
    }
    if (effectivePlanCode === 'memories') {
      return {
        ...planSpec.permissions,
        rsvp: true,
        photoBooth: true,
        liveGallery: true,
        guestbook: true,
        games: false,
        bigScreen: true,
      };
    }
    if (effectivePlanCode === 'experience') {
      return {
        ...planSpec.permissions,
        rsvp: true,
        photoBooth: true,
        liveGallery: true,
        guestbook: true,
        games: true,
        bigScreen: true,
      };
    }
    return planSpec.permissions;
  }, [effectivePlanCode, planSpec.permissions]);
  const showroomCategory = SLUG_TO_SHOWROOM_CATEGORY[resolvedSlug];

  usePageSeo({
    title: planCode || parsedUrlPlan
      ? `Plan ${planSpec.displayName} · Demostración Aurevia`
      : `${def.headline} · Demostración Aurevia`,
    description: planCode || parsedUrlPlan
      ? planSpec.ogDescription
      : `Explora la demostración oficial de ${def.categoryLabel} con Aurevia.`,
    noindex: false,
  });

  const requestedView = searchParams.get('exp') as DemoExperienceView | null;
  const [activeView, setActiveView] = useState<DemoExperienceView>(() => {
    if (requestedView === 'social' && perms.liveGallery) return 'social';
    if (requestedView === 'play' && perms.games) return 'play';
    return 'invitation';
  });

  // Acreditación de invitado de ejemplo (RSVP + Pase QR cuando el plan incluye Aurevia Guest)
  const rsvpScope = `commercial:${resolvedSlug}:${effectivePlanCode}`;
  const answer = useDemoRsvp(rsvpScope);
  const [qrPassModalOpen, setQrPassModalOpen] = useState(false);
  const confirmedGuest = useMemo(() => answer && { ...answer, table: def.exampleGuest.tableNumber ?? 4 }, [answer, def.exampleGuest.tableNumber]);
  const [passQrUrl, setPassQrUrl] = useState('');

  useEffect(() => {
    setActiveView('invitation');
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
    setActiveView(next);
    const params = new URLSearchParams(searchParams);
    if (next === 'invitation') params.delete('exp');
    else params.set('exp', next);
    setSearchParams(params, { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Configuración sincronizada estrictamente con los permisos reales del plan e identidad Luxury Light
  const effectiveConfig: InvitationConfig = useMemo(() => {
    const base = def.config;
    const socialEnabled = perms.liveGallery;
    const playEnabled = perms.games;
    const lightIdentity = DEMO_SLUG_LIGHT_IDENTITIES[resolvedSlug];
    const planKey: CommercialPlanKey =
      effectivePlanCode === 'essential' || effectivePlanCode === 'memories'
        ? effectivePlanCode
        : 'experience';
    const planCover = EXPERIENCE_PLAN_COVERS[showroomCategory]?.[planKey]?.src;

    return {
      ...base,
      sections: base.sections.map((section) => section.id === 'rsvp' ? { ...section, enabled: perms.rsvp } : section),
      heroPhotoPath: planCover ?? base.heroPhotoPath,
      theme: {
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
  }, [
    def.config,
    def.coupleOrHonoree,
    def.headline,
    effectivePlanCode,
    perms.bigScreen,
    perms.games,
    perms.liveGallery,
    perms.rsvp,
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

  const returnHref = `/experiencias?cat=${showroomCategory}&plan=${effectivePlanCode}`;
  const screenHref =
    planCode === 'signature'
      ? '/demo/impresiona/pantalla'
      : `${SLUG_TO_SCREEN_ROUTE[resolvedSlug]}?plan=${effectivePlanCode === 'memories' ? 'memories' : 'experience'}`;

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <DemoTopBar
        returnHref={returnHref}
        celebrationName={def.coupleOrHonoree}
        planName={planSpec.displayName}
        activeView={activeView}
        onSelectView={selectExperienceView}
        showRsvp={perms.rsvp}
        onOpenRsvp={() => {
          if (activeView !== 'invitation') selectExperienceView('invitation');
          requestAnimationFrame(() => document.getElementById('aurevia-rsvp-section')?.scrollIntoView());
        }}
        showSocial={perms.liveGallery}
        showPlay={perms.games}
        showBigScreen={perms.bigScreen}
        screenHref={screenHref}
        tableNumber={confirmedGuest?.decision === 'confirmed' && perms.tables ? confirmedGuest.table : null}
        onOpenQrPass={() => setQrPassModalOpen(true)}
      />

      {perms.rsvp && <DemoRsvpHost scope={rsvpScope} />}

      {/* 1. VISTA OFICIAL DE INVITACIÓN DIGITAL */}
      {activeView === 'invitation' && (
        <div style={{ backgroundColor: effectiveConfig.theme.backgroundColor }}>
          <UniversalInvitationRenderer
            key={`${resolvedSlug}-${effectivePlanCode}`}
            config={effectiveConfig}
            signedUrls={{}}
            slug={resolvedSlug}
            playVisibilitySource="demo"
            playEnabledOverride={Boolean(effectiveConfig.playV2?.enabled && !effectiveConfig.playV2.standaloneMode)}
            guestContext={syntheticGuestContext}
            isDraftPreview={false}
            onOpenSocial={
              perms.liveGallery ? () => selectExperienceView('social') : undefined
            }
            demoRsvpScope={rsvpScope}
          />
        </div>
      )}

      {/* 2. VISTA OFICIAL DE AUREVIA SOCIAL */}
      {activeView === 'social' && perms.liveGallery && (
        <AureviaSocialPage slugOverride={resolvedSlug} embeddedInDemo />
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
