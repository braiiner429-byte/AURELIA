/**
 * DemoEventPortalPage — Portal Unificado de Demostraciones Comerciales Aurevia.
 * - Reutiliza 100% los componentes oficiales actuales:
 *   UniversalInvitationRenderer + AureviaSocialPage + PlayV2GuestPortal.
 * - Muestra exclusivamente las experiencias correspondientes al plan o celebración configurada.
 * - Conserva la categoría seleccionada al regresar a /experiencias.
 * - Entorno estrictamente aislado: nunca toca datos reales ni otorga permisos administrativos.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  ExternalLink,
  Gamepad2,
  MailOpen,
  MonitorPlay,
  QrCode,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { RESTRUCTURED_PLANS, type PlanCode } from '@/features/commercial/commercialCatalog';
import { DEMO_EVENTS, type DemoSlug } from '@/features/demo/demoEventsData';
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import { PlayV2GuestPortal } from '@/features/play-v2/pages/PlayV2GuestPortal';
import { saveUnifiedGuestIdentity } from '@/features/social/guestSession';
import { AureviaSocialPage } from '@/features/social/pages/AureviaSocialPage';
import { createDefaultSocialConfig } from '@/features/social/types';
import { createDefaultPlayV2Config } from '@/features/play-v2/types';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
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
  const effectivePlanCode: PlanCode = planCode ?? def.recommendedPackageCode;
  const planSpec = RESTRUCTURED_PLANS[effectivePlanCode];
  const perms = planSpec.permissions;
  const showroomCategory = SLUG_TO_SHOWROOM_CATEGORY[resolvedSlug];

  usePageSeo({
    title: planCode
      ? `Plan ${planSpec.displayName} · Demostración Aurevia`
      : `${def.headline} · Demostración Aurevia`,
    description: planCode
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
  const [rsvpModalOpen, setRsvpModalOpen] = useState(false);
  const [qrPassModalOpen, setQrPassModalOpen] = useState(false);
  const [guestName, setGuestName] = useState(def.exampleGuest.members[0] ?? 'Invitado de Honor');
  const [guestTable, setGuestTable] = useState(String(def.exampleGuest.tableNumber ?? 4));
  const [confirmedGuest, setConfirmedGuest] = useState<{
    name: string;
    table: number;
  } | null>(null);
  const [passQrUrl, setPassQrUrl] = useState('');

  useEffect(() => {
    setActiveView('invitation');
    setConfirmedGuest(null);
    setGuestName(def.exampleGuest.members[0] ?? 'Invitado de Honor');
    setGuestTable(String(def.exampleGuest.tableNumber ?? 4));
  }, [def.exampleGuest.members, def.exampleGuest.tableNumber, resolvedSlug, effectivePlanCode]);

  useEffect(() => {
    if (!confirmedGuest || !perms.tables) {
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

  // Configuración sincronizada estrictamente con los permisos reales del plan
  const effectiveConfig: InvitationConfig = useMemo(() => {
    const base = def.config;
    const socialEnabled = perms.liveGallery;
    const playEnabled = perms.games;

    return {
      ...base,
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
  }, [def.config, def.coupleOrHonoree, def.headline, perms.bigScreen, perms.games, perms.liveGallery]);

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
          attendance_status: 'confirmed',
          dietary_notes: '',
          table_number: perms.tables ? confirmedGuest.table : null,
          table_name: perms.tables ? `Mesa ${confirmedGuest.table}` : null,
          seat_note: '',
        },
      ],
      rsvp: {
        overall_status: 'confirmed',
        confirmed_count: 1,
        dietary_summary: '',
        guest_message: '',
        data_consent_accepted: true,
        updated_at: new Date().toISOString(),
      },
    };
  }, [confirmedGuest, def.coupleOrHonoree, def.exampleGuest, perms.tables, resolvedSlug]);

  const returnHref = `/experiencias?cat=${showroomCategory}${
    planCode ? `&plan=${planCode}` : ''
  }`;
  const screenHref =
    planCode === 'signature'
      ? '/demo/impresiona/pantalla'
      : SLUG_TO_SCREEN_ROUTE[resolvedSlug];

  return (
    <div className="min-h-screen bg-[#FAF8F3]">
      {/* BARRA COMERCIAL SUPERIOR UNIFICADA (MUESTRA ÚNICAMENTE EXPERIENCIAS INCLUIDAS) */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#122620]/95 px-4 py-2.5 text-[#FAF8F3] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3">
            <Link
              to={returnHref}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#FAF8F3] transition hover:border-[#B99A61] hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#B99A61]" />
              <span>Experiencias</span>
            </Link>

            <div className="hidden sm:block">
              <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-[#B99A61]">
                {planCode ? `Demostración · Plan ${planSpec.displayName}` : def.categoryLabel}
              </p>
              <p className="font-serif text-base font-semibold leading-none text-white">
                {def.coupleOrHonoree}
              </p>
            </div>
          </div>

          <nav
            aria-label="Experiencias de la demostración"
            className="play-no-scrollbar flex items-center gap-1.5 overflow-x-auto"
          >
            <button
              type="button"
              onClick={() => selectExperienceView('invitation')}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                activeView === 'invitation'
                  ? 'bg-[#B99A61] text-[#14261F]'
                  : 'border border-white/15 bg-white/5 text-[#EDE5D8] hover:bg-white/15'
              }`}
            >
              <MailOpen className="h-3.5 w-3.5" />
              <span>Ver invitación</span>
            </button>

            {perms.liveGallery && (
              <button
                type="button"
                onClick={() => selectExperienceView('social')}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeView === 'social'
                    ? 'bg-[#B99A61] text-[#14261F]'
                    : 'border border-white/15 bg-white/5 text-[#EDE5D8] hover:bg-white/15'
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Explorar Social</span>
              </button>
            )}

            {perms.games && (
              <button
                type="button"
                onClick={() => selectExperienceView('play')}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeView === 'play'
                    ? 'bg-[#B99A61] text-[#14261F]'
                    : 'border border-white/15 bg-white/5 text-[#EDE5D8] hover:bg-white/15'
                }`}
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                <span>Probar Play</span>
              </button>
            )}

            {perms.bigScreen && (
              <Link
                to={screenHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#B99A61]/55 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#B99A61] hover:text-[#14261F]"
              >
                <MonitorPlay className="h-3.5 w-3.5" />
                <span>Ver pantalla gigante</span>
                <ExternalLink className="h-3 w-3 opacity-75" />
              </Link>
            )}

            {confirmedGuest && perms.tables && activeView === 'invitation' && (
              <button
                type="button"
                onClick={() => setQrPassModalOpen(true)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-300/40 bg-emerald-500/20 px-3 py-1.5 text-[11px] font-semibold text-emerald-100"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>Mesa {confirmedGuest.table}</span>
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* 1. VISTA OFICIAL DE INVITACIÓN DIGITAL */}
      {activeView === 'invitation' && (
        <div style={{ backgroundColor: effectiveConfig.theme.backgroundColor }}>
          <UniversalInvitationRenderer
            key={`${resolvedSlug}-${effectivePlanCode}`}
            config={effectiveConfig}
            signedUrls={{}}
            slug={resolvedSlug}
            guestToken={confirmedGuest ? 'demo-accredited' : null}
            guestContext={syntheticGuestContext}
            isDraftPreview={false}
            onOpenSocial={
              perms.liveGallery ? () => selectExperienceView('social') : undefined
            }
            onOpenDemoRsvp={() => setRsvpModalOpen(true)}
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

      {/* MODAL DE CONFIRMACIÓN RSVP Y PASE DE MESA EN DEMO */}
      {rsvpModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setRsvpModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-champagne/45 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
              Confirmación de Asistencia · Demostración
            </p>
            <h3 className="mt-1 font-serif text-2xl font-semibold text-emeraldDeep">
              {def.coupleOrHonoree}
            </h3>
            <p className="mt-1 text-xs text-graphite-muted">
              Al confirmar, tu nombre quedará acreditado automáticamente en las experiencias activas de esta celebración.
            </p>

            <div className="mt-4 space-y-3">
              <Input
                label="Nombre del invitado *"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
              />
              {perms.tables && (
                <Input
                  label="Mesa asignada"
                  type="number"
                  min={1}
                  max={40}
                  value={guestTable}
                  onChange={(e) => setGuestTable(e.target.value)}
                />
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setRsvpModalOpen(false)}>
                Cancelar
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const cleanName = guestName.trim();
                  if (cleanName.length < 2) return;
                  const tableNum = Math.max(1, Number(guestTable) || 1);
                  setConfirmedGuest({ name: cleanName, table: tableNum });
                  saveUnifiedGuestIdentity(resolvedSlug, {
                    displayName: cleanName,
                    tableLabel: perms.tables ? `Mesa ${tableNum}` : '',
                  });
                  setRsvpModalOpen(false);
                  if (perms.tables) setQrPassModalOpen(true);
                }}
              >
                Confirmar asistencia
              </Button>
            </div>
          </div>
        </div>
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
