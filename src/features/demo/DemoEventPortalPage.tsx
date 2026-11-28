import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  BellRing,
  BookHeart,
  Camera,
  CheckCircle2,
  Compass,
  Disc3,
  ExternalLink,
  Flame,
  Gamepad2,
  Gift,
  Grid3X3,
  Heart,
  HelpCircle,
  Home,
  MapPin,
  MessageCircle,
  Mic,
  MonitorPlay,
  PartyPopper,
  RotateCcw,
  Sparkles,
  ThumbsUp,
  Trophy,
  Tv,
} from 'lucide-react';
import { AmbientAudioControl, type AudioMood } from '@/components/cinematic/AmbientAudioControl';
import {
  AmbientGlow,
  GoldenBokeh,
  GoldenDust,
  PetalFlow,
} from '@/components/cinematic/LightingEffects';
import { EffectsToggleButton } from '@/components/cinematic/RevealOnScroll';
import { DemoIntroSequence } from '@/features/demo/DemoIntroSequence';
import { PhotoBoothExperience } from '@/features/photo-live/components/PhotoBoothExperience';
import { VoiceMemoriesSection } from '@/features/voice-memories/components/VoiceMemoriesSection';
import { EventAssistantWidget } from '@/features/templates/components/EventAssistantWidget';
import { InvitationBottomNav, type IntegratedNavSection } from '@/features/templates/components/InvitationBottomNav';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import { SignatureCanvas } from '@/features/memories/components/SignatureCanvas';
import { processMemoryPhoto } from '@/features/memories/utils/mediaProcessor';
import {
  DEMO_EVENTS,
  type DemoSlug,
  type DemoStage,
} from '@/features/demo/demoEventsData';
import {
  loadDemoSession,
  resetDemoSession,
  saveDemoSession,
  type DemoLiveSceneKey,
  type DemoSessionState,
} from '@/features/demo/demoSessionStore';
import { RESTRUCTURED_PLANS, type PlanCode } from '@/features/commercial/commercialCatalog';
import { getDemoCategoryWhatsAppUrl } from '@/features/demo/experiencesCatalog';
import { TEMPLATE_PRESETS, type TemplateId } from '@/types/template.types';
import { usePageSeo } from '@/lib/seo';

type PortalSection =
  | 'invitation'
  | 'rsvp'
  | 'table'
  | 'photos'
  | 'messages'
  | 'voice'
  | 'play'
  | 'dj'
  | 'ranking'
  | 'live';

const GUIDED_TOUR_STEPS: Array<{
  title: string;
  body: string;
  target: PortalSection;
  stage: DemoStage;
}> = [
  { title: '1. Invitación Personalizada', body: 'Así reciben tus invitados la invitación por WhatsApp, con portada, cuenta regresiva, mapa para llegar fácil e itinerario.', target: 'invitation', stage: 'before' },
  { title: '2. Confirmación de Asistencia', body: 'Confirman quiénes asistirán dentro de su cupo familiar y anotan si tienen alergias o preferencias de comida.', target: 'rsvp', stage: 'before' },
  { title: '3. Mi Mesa y Pase QR', body: 'Consultan su mesa asignada y obtienen su pase con código QR para agilizar la entrada en recepción.', target: 'table', stage: 'before' },
  { title: '4. Fotografías Compartidas', body: 'Suben las fotos que toman con su celular sin instalar aplicaciones (en esta prueba puedes subir hasta 5 fotos).', target: 'photos', stage: 'during' },
  { title: '5. Juegos en Vivo', body: 'Participan en preguntas sobre los anfitriones, bingo fotográfico, ruleta de premios, botón rápido y búsqueda de códigos QR.', target: 'play', stage: 'during' },
  { title: '6. Cabina Musical', body: 'Proponen canciones y votan por sus favoritas para que suenen en la fiesta.', target: 'dj', stage: 'during' },
  { title: '7. Pantalla Gigante', body: 'Abre la Pantalla Gigante en otra pestaña y observa cómo cambia en vivo según lo que elijas aquí.', target: 'live', stage: 'during' },
  { title: '8. Dedicatorias y Recuerdos', body: 'Al terminar la celebración, los invitados dejan mensajes con su firma y tú conservas todo el álbum.', target: 'messages', stage: 'after' },
];

export function DemoEventPortalPage({
  forcedSlug,
  planCode,
}: {
  forcedSlug?: DemoSlug;
  planCode?: PlanCode;
} = {}) {
  const { demoSlug = 'boda-valeria-alejandro' } = useParams<{ demoSlug: string }>();
  const resolvedSlug = forcedSlug ?? demoSlug;
  const def = DEMO_EVENTS[(resolvedSlug as DemoSlug) in DEMO_EVENTS ? (resolvedSlug as DemoSlug) : 'boda-valeria-alejandro'];
  const effectivePlanCode = planCode ?? def.recommendedPackageCode;
  const activePlan = planCode ? RESTRUCTURED_PLANS[planCode] : null;
  const perms = RESTRUCTURED_PLANS[effectivePlanCode].permissions;

  usePageSeo({
    title: activePlan ? activePlan.ogTitle : `${def.headline} · Demo Interactiva`,
    description: activePlan ? activePlan.ogDescription : `Explora la demostración completa de ${def.categoryLabel}`,
    canonicalPath: activePlan ? activePlan.demoPath : `/demo/${def.slug}`,
    ogImage: activePlan ? activePlan.coverImageUrl : def.coverPhotoUrl,
  });

  const [styleOverride, setStyleOverride] = useState<TemplateId | 'default'>('default');
  const effectiveConfig = useMemo(() => {
    const baseCfg =
      styleOverride === 'default'
        ? def.config
        : {
            ...def.config,
            templateId: styleOverride,
            theme: { ...TEMPLATE_PRESETS[styleOverride].theme },
          };

    // Evitar doble cortina de apertura: DemoIntroSequence ya presenta la intro cinematográfica del portal
    return baseCfg.motion
      ? {
          ...baseCfg,
          motion: {
            ...baseCfg.motion,
            introType: 'none' as const,
          },
        }
      : baseCfg;
  }, [def.config, styleOverride]);

  const [section, setSection] = useState<PortalSection>('invitation');
  const [stage, setStage] = useState<DemoStage>('before');
  const [session, setSession] = useState<DemoSessionState>(() => loadDemoSession(def.slug));
  const [tourIndex, setTourIndex] = useState<number | null>(null);
  const [qrPassUrl, setQrPassUrl] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [msgAuthor, setMsgAuthor] = useState('');
  const [msgText, setMsgText] = useState('');
  const [msgSig, setMsgSig] = useState('');
  const [photoFeedback, setPhotoFeedback] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(true);
  const [autoPlayAudio, setAutoPlayAudio] = useState(false);
  const [rouletteRotation, setRouletteRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSession(loadDemoSession(def.slug));
    setSection('invitation');
    setStage('before');
    setShowIntro(true);
    setAutoPlayAudio(false);
  }, [def.slug]);

  useEffect(() => {
    void QRCode.toDataURL(
      `${window.location.origin}/demo/${def.slug}?pass=${def.exampleGuest.passCode}`,
      { width: 260, margin: 2, color: { dark: '#193B32', light: '#FAF8F3' } },
    ).then(setQrPassUrl);
  }, [def.slug, def.exampleGuest.passCode]);

  const updateSession = (updater: (prev: DemoSessionState) => DemoSessionState) => {
    setSession((prev) => {
      const next = updater(prev);
      saveDemoSession(def.slug, next);
      return next;
    });
  };

  const handleReset = () => {
    const fresh = resetDemoSession(def.slug);
    setSession(fresh);
    setPhotoFeedback('Sesión de demostración restaurada a los datos de ejemplo.');
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const uploadedByVisitor = session.photos.filter((p) => !p.isExample).length;
    if (uploadedByVisitor >= 5) {
      setPhotoFeedback('Límite de demostración alcanzado (máx. 5 fotos por sesión).');
      return;
    }
    try {
      const processed = await processMemoryPhoto(file, 1200);
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        updateSession((prev) => ({
          ...prev,
          photos: [
            {
              id: `up-${Date.now()}`,
              title: 'Foto subida en demo',
              author: prev.participantName,
              tableName: `Mesa ${def.exampleGuest.tableNumber}`,
              dataUrl,
              isExample: false,
            },
            ...prev.photos,
          ],
        }));
        setPhotoFeedback('Fotografía optimizada y agregada a tu sesión demo.');
      };
      reader.readAsDataURL(processed.thumbFile);
    } catch (err) {
      setPhotoFeedback(err instanceof Error ? err.message : 'Formato no compatible.');
    }
  };

  const theme = def.config.theme;
  const isDark = (() => {
    const hex = theme.backgroundColor.replace('#', '');
    if (hex.length !== 6) return def.templateId === 'golden_night';
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
  })();
  const audioMood: AudioMood =
    def.slug === 'boda-valeria-alejandro' || def.slug === 'baby-shower-emma'
      ? 'wedding'
      : def.slug === 'xv-isabella'
        ? 'quinceanera'
        : def.slug === 'aurevia-business-summit-2027'
          ? 'commercial'
          : 'golden_night';

  const navItems: Array<{ id: PortalSection; label: string; icon: typeof Home; stageHint: DemoStage[]; enabled: boolean }> = [
    { id: 'invitation' as const, label: 'Invitación', icon: Home, stageHint: ['before', 'during', 'after'] as DemoStage[], enabled: true },
    { id: 'rsvp' as const, label: 'Confirmar Asistencia', icon: CheckCircle2, stageHint: ['before'] as DemoStage[], enabled: perms.rsvp },
    { id: 'table' as const, label: 'Mi Mesa y Pase', icon: MapPin, stageHint: ['before', 'during'] as DemoStage[], enabled: perms.tables },
    { id: 'photos' as const, label: 'Fotografías', icon: Camera, stageHint: ['during', 'after'] as DemoStage[], enabled: perms.liveGallery || perms.photoBooth },
    { id: 'messages' as const, label: 'Dedicatorias', icon: BookHeart, stageHint: ['during', 'after'] as DemoStage[], enabled: perms.guestbook },
    { id: 'voice' as const, label: 'Mensajes de Voz', icon: Mic, stageHint: ['during', 'after'] as DemoStage[], enabled: perms.voiceMemories },
    { id: 'play' as const, label: 'Juegos', icon: Gamepad2, stageHint: ['during'] as DemoStage[], enabled: perms.games },
    { id: 'dj' as const, label: 'Cabina Musical', icon: Disc3, stageHint: ['during'] as DemoStage[], enabled: perms.djBooth },
    { id: 'ranking' as const, label: 'Tabla de Puntos', icon: Trophy, stageHint: ['during', 'after'] as DemoStage[], enabled: perms.games },
    { id: 'live' as const, label: 'Pantalla Gigante', icon: Tv, stageHint: ['during'] as DemoStage[], enabled: perms.bigScreen },
  ].filter((item) => item.enabled);

  const quoteLink = useMemo(() => {
    const pkgMap: Record<string, string> = {
      essential: 'essential',
      memories: 'memories',
      experience: 'experience',
      signature: 'signature',
    };
    return `/?template=${def.templateId}&pkg=${pkgMap[def.recommendedPackageCode]}#paquetes`;
  }, [def.templateId, def.recommendedPackageCode]);

  const whatsappDemoUrl = getDemoCategoryWhatsAppUrl(def.slug, def.categoryLabel, def.headline);

  const handleStageSwitch = (nextStage: DemoStage) => {
    setStage(nextStage);
    if (nextStage === 'before') setSection('invitation');
    if (nextStage === 'during') setSection(perms.games ? 'play' : 'photos');
    if (nextStage === 'after') setSection('photos');
  };

  return (
    <div className="min-h-screen pb-20" style={{ backgroundColor: theme.backgroundColor, color: theme.textColor }}>
      {/* Barra superior exclusiva del modo demo (aislada) */}
      <div className="border-b border-black/10 bg-[#193B32] px-3 py-2 text-[#FAF8F3]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2">
            <Link to="/experiencias" className="inline-flex items-center gap-1 font-semibold text-[#B99A61] hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" />
              Experiencias
            </Link>
            <span className="text-white/30">|</span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 font-medium">
              {activePlan ? `Plan ${activePlan.displayName} · ${activePlan.priceCop.toLocaleString('es-CO')} COP` : 'Modo de Prueba Interactivo'}
            </span>
            <select
              aria-label="Cambiar estilo visual"
              value={styleOverride}
              onChange={(e) => setStyleOverride(e.target.value as TemplateId | 'default')}
              className="rounded-full border border-white/20 bg-black/30 px-2.5 py-0.5 text-[10px] font-semibold text-[#F3DFA2]"
            >
              <option value="default">Estilo: {activePlan?.demoStyleName ?? 'Original'}</option>
              <option value="xv_glam">Estilo: XV Glam</option>
              <option value="luxury_classic">Estilo: Romantic Cinema</option>
              <option value="royal_emerald">Estilo: Royal Fantasy</option>
              <option value="golden_night">Estilo: Golden Night</option>
            </select>
          </div>

          {/* Selector de etapas */}
          <div className="flex items-center gap-1 rounded-full bg-black/30 p-0.5">
            {(
              [
                { id: 'before', label: 'Antes del evento' },
                { id: 'during', label: 'Durante la fiesta' },
                { id: 'after', label: 'Después' },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => handleStageSwitch(st.id)}
                className={`rounded-full px-2.5 py-1 font-semibold transition ${
                  stage === st.id ? 'bg-[#B99A61] text-[#193B32]' : 'text-white/75 hover:text-white'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AmbientAudioControl mood={audioMood} dark autoRequestPlay={autoPlayAudio} />
            <EffectsToggleButton dark />
            {!showIntro && (
              <button
                type="button"
                onClick={() => setShowIntro(true)}
                className="inline-flex items-center gap-1 rounded-full border border-[#B99A61]/50 px-2.5 py-1 text-[#B99A61] hover:bg-[#B99A61]/10"
              >
                <Sparkles className="h-3 w-3" />
                Ver apertura
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowIntro(false);
                setTourIndex(0);
                setStage(GUIDED_TOUR_STEPS[0].stage);
                setSection(GUIDED_TOUR_STEPS[0].target);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#B99A61]/50 px-2.5 py-1 text-[#B99A61] hover:bg-[#B99A61]/10"
            >
              <HelpCircle className="h-3 w-3" />
              Guía paso a paso
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 text-white/85 hover:bg-white/10"
            >
              <RotateCcw className="h-3 w-3" />
              Reiniciar prueba
            </button>
          </div>
        </div>
      </div>

      {showIntro ? (
        <DemoIntroSequence
          def={def}
          onComplete={(withSound) => {
            setAutoPlayAudio(withSound);
            setShowIntro(false);
          }}
        />
      ) : (
        <>

      {/* Identidad dinámica del evento (sin fijar marca AUREVIA) */}
      <header
        className="relative overflow-hidden px-4 py-6 text-center"
        style={{
          backgroundColor: isDark ? '#161922' : theme.primaryColor,
          color: '#FAF8F3',
        }}
      >
        <AmbientGlow color="rgba(185, 154, 97, 0.2)" position="center" />
        {def.slug === 'boda-valeria-alejandro' && <PetalFlow count={8} />}
        {def.slug === 'xv-isabella' && <GoldenDust density={16} color="212, 175, 55" />}
        {def.slug === 'cumpleanos-golden-night' && <GoldenBokeh count={4} tone="champagne" />}
        <div className="relative z-10 mx-auto max-w-4xl">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em]" style={{ color: theme.accentColor }}>
            {def.config.monogram} · {def.dateLabel}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl">{def.headline}</h1>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] text-white/80">
            <span>Invitado ejemplo: <strong>{session.participantName}</strong></span>
            <span>·</span>
            <span>Mesa #{def.exampleGuest.tableNumber} ({def.exampleGuest.tableName})</span>
            <span>·</span>
            <span className="font-mono font-bold" style={{ color: theme.accentColor }}>
              {session.myPoints} pts
            </span>
          </div>
        </div>
      </header>

      {/* Navegación móvil integrada del evento */}
      <nav className="sticky top-0 z-30 border-b border-black/10 bg-white/95 px-2 py-2 text-[#202320] backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl gap-1.5 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            const isStageMatch = item.stageHint.includes(stage);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#193B32] text-[#FAF8F3]'
                    : isStageMatch
                      ? 'bg-[#EDE5D8]/70 text-[#193B32] hover:bg-[#EDE5D8]'
                      : 'text-[#585E58] hover:bg-gray-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Recorrido guiado opcional */}
      {tourIndex !== null && (
        <div className="mx-auto mt-4 max-w-3xl px-4">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#B99A61] bg-[#193B32] p-4 text-[#FAF8F3] shadow-lg sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#B99A61]">
                Recorrido Guiado ({tourIndex + 1} / {GUIDED_TOUR_STEPS.length})
              </p>
              <h2 className="font-serif text-lg font-bold">{GUIDED_TOUR_STEPS[tourIndex].title}</h2>
              <p className="text-xs text-white/80">{GUIDED_TOUR_STEPS[tourIndex].body}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => setTourIndex(null)}
                className="rounded-full border border-white/25 px-3 py-1.5 text-xs text-white/85"
              >
                Omitir
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextIdx = tourIndex + 1;
                  if (nextIdx >= GUIDED_TOUR_STEPS.length) {
                    setTourIndex(null);
                    return;
                  }
                  setTourIndex(nextIdx);
                  setStage(GUIDED_TOUR_STEPS[nextIdx].stage);
                  setSection(GUIDED_TOUR_STEPS[nextIdx].target);
                }}
                className="rounded-full bg-[#B99A61] px-4 py-1.5 text-xs font-bold text-[#193B32]"
              >
                {tourIndex + 1 >= GUIDED_TOUR_STEPS.length ? 'Finalizar' : 'Siguiente →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contenido por sección */}
      <main className="mx-auto max-w-4xl px-4 py-6">
        {section !== 'invitation' && (
          <div className="mb-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSection('invitation')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#193B32]/25 bg-white px-4 py-2 text-xs font-semibold text-[#193B32] shadow-sm transition hover:bg-[#EDE5D8]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a la invitación
            </button>
            <span className="text-[11px] font-medium opacity-75">
              Estás probando una actividad del evento
            </span>
          </div>
        )}

        {section === 'invitation' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#EDE5D8] bg-white/95 p-4 text-xs text-[#585E58] shadow-sm">
              <strong className="text-[#193B32]">Cómo explorar este ejemplo:</strong> Desliza hacia abajo para ver la invitación completa (portada, cuenta regresiva, mapa, horario y vestimenta). Luego usa las pestañas de arriba para probar la confirmación de asistencia, la mesa con código QR, el álbum de fotos, los juegos y la pantalla gigante.
            </div>
            <UniversalInvitationRenderer
              config={effectiveConfig}
              signedUrls={{}}
              viewportMode="desktop"
              photoLiveAllowed={perms.photoBooth}
              liveGalleryPhotos={session.photos.map((p, idx) => ({
                id: p.id,
                url: p.dataUrl,
                caption: p.title,
                featured: idx === 0,
                isExample: p.isExample,
              }))}
              onExploreGallery={() => setSection('photos')}
              onOpenDemoRsvp={() => {
                setSection('rsvp');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onUploadPhoto={async (composed, caption) => {
                const uploadedByVisitor = session.photos.filter((p) => !p.isExample).length;
                if (uploadedByVisitor >= 5) {
                  throw new Error('Límite de demostración alcanzado (máx. 5 fotos por sesión).');
                }
                const dataUrl = await new Promise<string>((resolve) => {
                  const reader = new FileReader();
                  reader.onload = () => resolve(String(reader.result || ''));
                  reader.readAsDataURL(composed.thumbFile);
                });
                updateSession((prev) => ({
                  ...prev,
                  photos: [
                    {
                      id: `booth-${Date.now()}`,
                      title: caption.trim() || 'Foto desde Cabina Photo Live',
                      author: prev.participantName,
                      tableName: `Mesa ${def.exampleGuest.tableNumber}`,
                      dataUrl,
                      isExample: false,
                    },
                    ...prev.photos,
                  ],
                }));
              }}
            />
          </div>
        )}

        {section === 'rsvp' && (
          <div className="rounded-3xl border border-[#EDE5D8] bg-white p-6 text-[#202320] shadow-sm sm:p-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#826735]">
              Confirmación de Asistencia (Prueba Interactiva)
            </p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
              {def.exampleGuest.groupName}
            </h2>
            <p className="mt-2 rounded-xl bg-[#FAF8F3] p-3 text-xs leading-relaxed text-[#585E58]">
              <strong className="text-[#193B32]">¿Qué estás probando?</strong> Así confirma una familia invitada desde su celular. Marca quiénes asistirán (máximo {def.exampleGuest.authorizedQuota} cupos), escribe si hay alergias alimentarias y presiona confirmar.
            </p>

            <div className="mt-5 space-y-2">
              {def.exampleGuest.members.map((member) => {
                const checked = session.attendingMembers.includes(member);
                return (
                  <label
                    key={member}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-[#EDE5D8] bg-[#FAF8F3] px-4 py-3 text-sm"
                  >
                    <span className="font-medium">{member}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        updateSession((prev) => ({
                          ...prev,
                          attendingMembers: checked
                            ? prev.attendingMembers.filter((m) => m !== member)
                            : [...prev.attendingMembers, member],
                        }))
                      }
                    />
                  </label>
                );
              })}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={session.dietaryNote}
                onChange={(e) => updateSession((prev) => ({ ...prev, dietaryNote: e.target.value }))}
                placeholder="Alergias o restricciones alimentarias (opcional)"
                className="w-full rounded-xl border border-[#EDE5D8] px-3.5 py-2.5 text-sm"
              />
              <select
                defaultValue=""
                className="w-full rounded-xl border border-[#EDE5D8] bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="">Menú estándar del evento</option>
                <option value="Vegetariano">Menú Vegetariano</option>
                <option value="Vegano">Menú Vegano</option>
                <option value="Infantil">Menú Infantil</option>
                <option value="Sin Gluten">Sin Gluten / Celíaco</option>
              </select>
              <input
                type="text"
                placeholder="Necesidades de accesibilidad (opcional)"
                className="w-full rounded-xl border border-[#EDE5D8] px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Observaciones adicionales (opcional)"
                className="w-full rounded-xl border border-[#EDE5D8] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => updateSession((prev) => ({ ...prev, rsvpStatus: 'confirmed' }))}
                className="rounded-full bg-[#193B32] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
              >
                Confirmar Asistencia ({session.attendingMembers.length})
              </button>
              <button
                type="button"
                onClick={() => updateSession((prev) => ({ ...prev, rsvpStatus: 'declined' }))}
                className="rounded-full border border-[#EDE5D8] px-5 py-2.5 text-xs font-semibold text-[#585E58]"
              >
                No podré asistir
              </button>
            </div>

            {session.rsvpStatus !== 'pending' && (
              <div className="mt-4 rounded-xl bg-[#EDE5D8]/60 p-3.5 text-xs font-semibold text-[#193B32]">
                {session.rsvpStatus === 'confirmed'
                  ? `¡Asistencia confirmada para ${session.attendingMembers.length} invitado(s)! Tu pase QR ya está listo en "Mi Mesa".`
                  : 'Registramos que no podrás acompañarnos en esta ocasión.'}
              </div>
            )}
          </div>
        )}

        {section === 'table' && perms.tables && (
          <div className="rounded-3xl border border-[#EDE5D8] bg-white p-6 text-center text-[#202320] shadow-sm sm:p-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#826735]">
              Mi Mesa y Pase de Entrada con Código QR
            </p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-[#193B32]">
              Mesa #{def.exampleGuest.tableNumber} · {def.exampleGuest.tableName}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#585E58]">
              Cada invitado confirmado ve aquí su mesa asignada y su código QR personal para agilizar el ingreso en recepción, sin filas ni listas en papel.
            </p>
            <p className="mt-2 text-xs text-[#585E58]">
              Grupo: {def.exampleGuest.groupName} · Código de pase: <strong>{def.exampleGuest.passCode}</strong>
            </p>
            {qrPassUrl && (
              <div className="mx-auto mt-5 w-fit rounded-2xl border border-[#EDE5D8] bg-[#FAF8F3] p-4">
                <img src={qrPassUrl} alt="Pase QR de ejemplo" className="h-44 w-44" />
              </div>
            )}
          </div>
        )}

        {section === 'photos' && (perms.liveGallery || perms.photoBooth) && (
          <div className="space-y-5 rounded-3xl border border-[#EDE5D8] bg-white p-6 text-[#202320] shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-3xl font-semibold text-[#193B32]">
                  Álbum de Fotografías Compartidas
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#585E58]">
                  Tus invitados escanean el código QR de su mesa y suben fotos al instante desde su celular, sin instalar aplicaciones. Prueba subir una foto de ejemplo (hasta 5 en esta demostración).
                </p>
              </div>
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-full bg-[#193B32] px-5 py-2.5 text-xs font-semibold text-white"
              >
                <Camera className="h-4 w-4" />
                Subir Foto de Prueba
              </button>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </div>

            {photoFeedback && (
              <p className="rounded-xl bg-[#EDE5D8]/60 px-3.5 py-2 text-xs font-semibold text-[#193B32]">
                {photoFeedback}
              </p>
            )}

            <PhotoBoothExperience
              slug={def.slug}
              eventType={def.config.eventType}
              honorees={def.config.honorees}
              theme={{
                primaryColor: theme.primaryColor,
                accentColor: theme.accentColor,
              }}
              moderationRequired={false}
              onUploadReadyPhoto={async (composed, caption) => {
                const uploadedByVisitor = session.photos.filter((p) => !p.isExample).length;
                if (uploadedByVisitor >= 5) {
                  throw new Error('Límite de demostración alcanzado (máx. 5 fotos por sesión).');
                }
                const dataUrl = await new Promise<string>((resolve) => {
                  const reader = new FileReader();
                  reader.onload = () => resolve(String(reader.result || ''));
                  reader.readAsDataURL(composed.thumbFile);
                });
                updateSession((prev) => ({
                  ...prev,
                  photos: [
                    {
                      id: `booth-${Date.now()}`,
                      title: caption.trim() || 'Foto desde Cabina Photo Live',
                      author: prev.participantName,
                      tableName: `Mesa ${def.exampleGuest.tableNumber}`,
                      dataUrl,
                      isExample: false,
                    },
                    ...prev.photos,
                  ],
                }));
              }}
            />

            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {session.photos.map((p) => (
                <div key={p.id} className="overflow-hidden rounded-2xl border border-[#EDE5D8] bg-[#FAF8F3]">
                  <img src={p.dataUrl} alt={p.title} className="aspect-[4/3] w-full object-cover" />
                  <div className="p-3 text-xs">
                    <p className="font-semibold text-[#193B32]">{p.title}</p>
                    <p className="text-[#585E58]">{p.author} · {p.tableName}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'messages' && perms.guestbook && (
          <div className="space-y-5 rounded-3xl border border-[#EDE5D8] bg-white p-6 text-[#202320] shadow-sm">
            <div>
              <h2 className="font-serif text-3xl font-semibold text-[#193B32]">
                Libro de Dedicatorias y Firmas
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#585E58]">
                Tus invitados pueden escribir un mensaje de cariño y dibujar su firma con el dedo desde el celular. Escribe un mensaje de prueba para verlo publicado abajo.
              </p>
            </div>

            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                if (!msgText.trim()) return;
                updateSession((prev) => ({
                  ...prev,
                  messages: [
                    {
                      id: `msg-${Date.now()}`,
                      author: msgAuthor.trim() || prev.participantName,
                      text: msgText.trim(),
                      isExample: false,
                      createdAt: 'Tu dedicatoria demo',
                    },
                    ...prev.messages,
                  ],
                }));
                setMsgText('');
              }}
              className="space-y-3 rounded-2xl bg-[#FAF8F3] p-4"
            >
              <input
                type="text"
                value={msgAuthor}
                onChange={(e) => setMsgAuthor(e.target.value)}
                placeholder="Tu nombre (opcional)"
                className="w-full rounded-xl border border-[#EDE5D8] bg-white px-3.5 py-2 text-sm"
              />
              <textarea
                required
                rows={3}
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder="Escribe tus buenos deseos..."
                className="w-full rounded-xl border border-[#EDE5D8] bg-white px-3.5 py-2 text-sm"
              />
              <SignatureCanvas onChange={setMsgSig} />
              {msgSig && <p className="text-[11px] text-[#193B32]">Firma capturada correctamente.</p>}
              <button
                type="submit"
                className="rounded-full bg-[#193B32] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
              >
                Publicar Dedicatoria Demo
              </button>
            </form>

            <div className="space-y-3">
              {session.messages.map((m) => (
                <div key={m.id} className="rounded-2xl border border-[#EDE5D8] bg-[#FAF8F3] p-4">
                  <p className="font-serif text-lg italic text-[#193B32]">“{m.text}”</p>
                  <p className="mt-1 text-xs font-semibold text-[#826735]">
                    — {m.author} · {m.createdAt}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'play' && perms.games && (
          <div className="space-y-5 text-[#202320]">
            {/* Reacciones Live */}
            <div className="rounded-3xl border border-[#EDE5D8] bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#193B32]">Reacciones en Vivo</p>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {(
                  [
                    { k: 'heart', label: 'Amor', icon: Heart },
                    { k: 'clap', label: 'Aplausos', icon: ThumbsUp },
                    { k: 'party', label: 'Fiesta', icon: PartyPopper },
                    { k: 'star', label: 'Estrella', icon: Sparkles },
                  ] as const
                ).map((r) => {
                  const Icon = r.icon;
                  return (
                    <button
                      key={r.k}
                      type="button"
                      onClick={() =>
                        updateSession((prev) => ({
                          ...prev,
                          reactions: { ...prev.reactions, [r.k]: prev.reactions[r.k] + 1 },
                        }))
                      }
                      className="flex flex-col items-center gap-1 rounded-2xl bg-[#FAF8F3] py-3 text-xs font-semibold hover:bg-[#EDE5D8]"
                    >
                      <Icon className="h-5 w-5 text-[#193B32]" />
                      <span>{r.label}</span>
                      <span className="font-mono font-bold">{session.reactions[r.k]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Trivia Personalizada */}
            <div className="rounded-3xl border border-[#EDE5D8] bg-white p-5 space-y-4">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#193B32]">Preguntas sobre los Anfitriones</h3>
                <p className="mt-1 text-xs text-[#585E58]">
                  Elige la respuesta correcta en cada pregunta para sumar puntos a tu mesa.
                </p>
              </div>
              {def.trivia.map((q) => {
                const chosen = session.triviaAnswers[q.id];
                return (
                  <div key={q.id} className="rounded-2xl bg-[#FAF8F3] p-4">
                    <p className="font-semibold text-sm text-[#193B32]">
                      {q.question} <span className="text-xs text-[#826735]">(+{q.points} pts)</span>
                    </p>
                    <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt, idx) => {
                        const isPicked = chosen === idx;
                        const isRight = chosen !== undefined && idx === q.correctIndex;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={chosen !== undefined}
                            onClick={() =>
                              updateSession((prev) => ({
                                ...prev,
                                triviaAnswers: { ...prev.triviaAnswers, [q.id]: idx },
                                myPoints:
                                  prev.myPoints + (idx === q.correctIndex ? q.points : 0),
                              }))
                            }
                            className={`rounded-xl border px-3 py-2 text-left text-xs font-medium ${
                              isRight
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                                : isPicked
                                  ? 'border-rose-400 bg-rose-50 text-rose-900'
                                  : 'border-[#EDE5D8] bg-white'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bingo 3x3 */}
            <div className="rounded-3xl border border-[#EDE5D8] bg-white p-5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-serif text-2xl font-semibold text-[#193B32]">
                  <Grid3X3 className="h-5 w-5 text-[#B99A61]" />
                  Bingo Fotográfico 3×3
                </h3>
                <span className="text-xs font-bold text-[#826735]">
                  {session.bingoCompletedIds.length} / 9
                </span>
              </div>
              <p className="mt-1 text-xs text-[#585E58]">
                Toca cada reto del tablero para simular que completaste esa foto durante la fiesta (+50 pts por casilla).
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {def.bingoMissions.map((mission, idx) => {
                  const mid = `b-${idx}`;
                  const done = session.bingoCompletedIds.includes(mid);
                  return (
                    <button
                      key={mid}
                      type="button"
                      onClick={() => {
                        if (done) return;
                        updateSession((prev) => ({
                          ...prev,
                          bingoCompletedIds: [...prev.bingoCompletedIds, mid],
                          myPoints: prev.myPoints + 50,
                        }));
                      }}
                      className={`min-h-[76px] rounded-xl border p-2 text-center text-[11px] font-semibold ${
                        done
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                          : 'border-[#EDE5D8] bg-[#FAF8F3]'
                      }`}
                    >
                      {mission}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ruleta de Premios + Botón Rápido + Búsqueda QR */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl border border-[#EDE5D8] bg-white p-5 space-y-3">
                <h3 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#193B32]">
                  <Gift className="h-5 w-5 text-[#B99A61]" />
                  Ruleta de Premios
                </h3>
                <p className="text-xs text-[#585E58]">
                  Sortea un premio al azar entre las mesas e invitados conectados.
                </p>

                {/* Ruleta visual giratoria */}
                <div className="relative mx-auto my-2 flex h-32 w-32 items-center justify-center">
                  <div className="absolute -top-1.5 z-10 h-3 w-3 rotate-45 bg-[#193B32]" />
                  <svg
                    viewBox="0 0 100 100"
                    className="h-28 w-28 drop-shadow-md transition-transform duration-[1600ms] ease-out"
                    style={{ transform: `rotate(${rouletteRotation}deg)` }}
                  >
                    <circle cx="50" cy="50" r="46" fill="#FAF8F3" stroke="#B99A61" strokeWidth="3" />
                    <path d="M50 50 L50 4 A46 46 0 0 1 96 50 Z" fill="#193B32" />
                    <path d="M50 50 L96 50 A46 46 0 0 1 50 96 Z" fill="#B99A61" />
                    <path d="M50 50 L50 96 A46 46 0 0 1 4 50 Z" fill="#EDE5D8" />
                    <path d="M50 50 L4 50 A46 46 0 0 1 50 4 Z" fill="#235044" />
                    <circle cx="50" cy="50" r="10" fill="#FAF8F3" stroke="#826735" strokeWidth="2" />
                  </svg>
                </div>

                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={() => {
                    setIsSpinning(true);
                    setRouletteRotation((r) => r + 720 + Math.floor(Math.random() * 360));
                    window.setTimeout(() => {
                      const prize = def.rafflePrizes[Math.floor(Math.random() * def.rafflePrizes.length)];
                      const candidates = [session.participantName, ...def.tables.map((t) => t.name)];
                      const winner = candidates[Math.floor(Math.random() * candidates.length)];
                      updateSession((prev) => ({
                        ...prev,
                        lastRaffleWinner: { prize, winner },
                        liveScene: 'raffle',
                      }));
                      setIsSpinning(false);
                    }, 1200);
                  }}
                  className="w-full rounded-full bg-[#193B32] py-2.5 text-xs font-semibold text-white transition hover:bg-[#235044] disabled:opacity-60"
                >
                  {isSpinning ? 'Girando ruleta...' : 'Girar Ruleta de Prueba'}
                </button>
                {session.lastRaffleWinner && (
                  <p className="anim-editorial_reveal rounded-xl border border-[#B99A61]/40 bg-[#FAF8F3] p-3 text-xs font-semibold text-[#193B32]">
                    Ganador: <strong>{session.lastRaffleWinner.winner}</strong> ({session.lastRaffleWinner.prize})
                  </p>
                )}
              </div>

              <div className="flex flex-col justify-between rounded-3xl border border-[#EDE5D8] bg-white p-5 space-y-3">
                <div>
                  <h3 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#193B32]">
                    <BellRing className="h-5 w-5 text-[#B99A61]" />
                    Botón Rápido de Concurso
                  </h3>
                  <p className="mt-1 text-xs text-[#585E58]">
                    Para juegos de rapidez: el primer invitado en pulsar el botón gana el turno.
                  </p>
                </div>
                <div className="relative flex items-center justify-center py-4">
                  {!session.buzzerPressedAt && (
                    <span
                      aria-hidden="true"
                      className="absolute h-20 w-20 rounded-full bg-[#B99A61]/40"
                      style={{ animation: 'aureviaPulseRing 2s ease-out infinite' }}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      updateSession((prev) => ({
                        ...prev,
                        buzzerPressedAt: new Date().toLocaleTimeString(),
                        myPoints: prev.buzzerPressedAt ? prev.myPoints : prev.myPoints + 40,
                      }))
                    }
                    className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full border-4 text-center text-[11px] font-bold shadow-lg transition active:scale-95 ${
                      session.buzzerPressedAt
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : 'border-[#FAF8F3] bg-[#B99A61] text-[#193B32] hover:bg-[#d4af37]'
                    }`}
                  >
                    {session.buzzerPressedAt ? '¡LISTO!' : 'PULSAR (+40)'}
                  </button>
                </div>
                <p className="text-center text-[11px] font-medium text-[#585E58]">
                  {session.buzzerPressedAt
                    ? `¡Pulsado a las ${session.buzzerPressedAt}!`
                    : 'Toca el botón dorado para registrar tu turno.'}
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-[#EDE5D8] bg-white p-5 space-y-3">
              <h3 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#193B32]">
                <Compass className="h-5 w-5 text-[#B99A61]" />
                Búsqueda de Códigos QR en el Salón
              </h3>
              <p className="text-xs text-[#585E58]">
                Los invitados recorren el salón buscando pistas y escanean códigos QR escondidos para sumar puntos. Toca una estación para simular el escaneo.
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                {def.qrStations.map((st) => {
                  const claimed = session.qrClaimedIds.includes(st.id);
                  return (
                    <button
                      key={st.id}
                      type="button"
                      disabled={claimed}
                      onClick={() =>
                        updateSession((prev) => ({
                          ...prev,
                          qrClaimedIds: [...prev.qrClaimedIds, st.id],
                          myPoints: prev.myPoints + st.points,
                        }))
                      }
                      className={`rounded-xl border p-3 text-left text-xs ${
                        claimed ? 'border-emerald-400 bg-emerald-50' : 'border-[#EDE5D8] bg-[#FAF8F3]'
                      }`}
                    >
                      <p className="font-bold text-[#193B32]">#{st.order} · {st.title}</p>
                      <p className="text-[11px] text-[#585E58]">{st.clue}</p>
                      <p className="mt-1 font-mono font-bold text-[#826735]">
                        {claimed ? 'Encontrada ✓' : `Probar escaneo (+${st.points} pts)`}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {section === 'dj' && perms.djBooth && (
          <div className="space-y-4 rounded-3xl border border-[#EDE5D8] bg-white p-6 text-[#202320]">
            <div>
              <h2 className="font-serif text-3xl font-semibold text-[#193B32]">Cabina Musical Interactiva</h2>
              <p className="mt-1 text-xs text-[#585E58]">
                Tus invitados pueden proponer canciones o votar por las que ya están en lista para que el DJ las ponga primero.
              </p>
            </div>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                if (!songTitle.trim() || !songArtist.trim()) return;
                updateSession((prev) => ({
                  ...prev,
                  songs: [
                    {
                      id: `s-${Date.now()}`,
                      title: songTitle.trim(),
                      artist: songArtist.trim(),
                      votes: 1,
                      status: 'approved',
                    },
                    ...prev.songs,
                  ],
                }));
                setSongTitle('');
                setSongArtist('');
              }}
              className="grid gap-2 sm:grid-cols-3"
            >
              <input
                type="text"
                required
                value={songTitle}
                onChange={(e) => setSongTitle(e.target.value)}
                placeholder="Canción"
                className="rounded-xl border border-[#EDE5D8] px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={songArtist}
                onChange={(e) => setSongArtist(e.target.value)}
                placeholder="Artista"
                className="rounded-xl border border-[#EDE5D8] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#193B32] px-4 py-2 text-xs font-semibold text-white"
              >
                Solicitar Canción
              </button>
            </form>

            <div className="space-y-2.5">
              {(() => {
                const sorted = [...session.songs].sort((a, b) => b.votes - a.votes);
                const maxVotes = Math.max(1, sorted[0]?.votes ?? 1);
                return sorted.map((s) => {
                  const voted = session.votedSongIds.includes(s.id);
                  const pct = Math.round((s.votes / maxVotes) * 100);
                  return (
                    <div
                      key={s.id}
                      className="rounded-2xl border border-[#EDE5D8] bg-[#FAF8F3] px-4 py-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#193B32]">
                            {s.title} — {s.artist}{' '}
                            {s.duelTag && (
                              <span className="ml-1 rounded bg-[#EDE5D8] px-2 py-0.5 text-[10px]">
                                {s.duelTag}
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-[#585E58]">
                            Estado: {s.status === 'played' ? 'Ya sonó' : s.status === 'approved' ? 'En lista' : 'Pendiente de aprobación'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateSession((prev) => ({
                              ...prev,
                              votedSongIds: voted
                                ? prev.votedSongIds.filter((x) => x !== s.id)
                                : [...prev.votedSongIds, s.id],
                              songs: prev.songs.map((row) =>
                                row.id === s.id
                                  ? { ...row, votes: row.votes + (voted ? -1 : 1) }
                                  : row,
                              ),
                            }))
                          }
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 font-bold transition ${
                            voted ? 'bg-[#193B32] text-white' : 'border border-[#EDE5D8] bg-white hover:border-[#B99A61]'
                          }`}
                        >
                          <Flame className="h-3.5 w-3.5 text-[#B99A61]" />
                          {s.votes}
                        </button>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EDE5D8]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#193B32] to-[#B99A61] transition-all duration-700"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        )}

        {section === 'ranking' && perms.games && (
          <div className="space-y-5 rounded-3xl border border-[#EDE5D8] bg-white p-6 text-[#202320]">
            <div>
              <h2 className="font-serif text-3xl font-semibold text-[#193B32]">
                Tabla de Puntos por Mesas
              </h2>
              <p className="mt-1 text-xs text-[#585E58]">
                Cada mesa suma puntos cuando sus invitados participan en preguntas, bingo, búsqueda QR y concursos.
              </p>
            </div>
            {(() => {
              const ranked = def.tables
                .map((t, idx) => ({
                  ...t,
                  total: t.basePoints + (idx === 2 ? session.myPoints : 0),
                }))
                .sort((a, b) => b.total - a.total);
              const maxPts = Math.max(1, ranked[0]?.total ?? 1);
              return (
                <>
                  {/* Podio Top 3 */}
                  <div className="grid grid-cols-3 gap-2.5 rounded-2xl bg-[#193B32] p-4 text-center text-[#FAF8F3]">
                    {ranked.slice(0, 3).map((t, pos) => (
                      <div
                        key={t.id}
                        className={`rounded-xl p-3 ${
                          pos === 0 ? 'bg-[#B99A61] text-[#193B32]' : 'bg-white/10'
                        }`}
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wider">
                          #{pos + 1} Lugar
                        </p>
                        <p className="mt-1 truncate text-xs font-bold">{t.name}</p>
                        <p className="mt-1 font-mono text-sm font-extrabold">{t.total} pts</p>
                      </div>
                    ))}
                  </div>

                  {/* Barras dinámicas */}
                  <div className="space-y-2.5">
                    {ranked.map((t, i) => (
                      <div
                        key={t.id}
                        className="rounded-xl bg-[#FAF8F3] px-4 py-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#193B32]">
                            #{i + 1} · {t.name} ({t.membersCount} participantes)
                          </span>
                          <span className="font-mono font-bold text-[#826735]">
                            {t.total} pts
                          </span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EDE5D8]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#193B32] to-[#B99A61] transition-all duration-700"
                            style={{ width: `${Math.round((t.total / maxPts) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {section === 'live' && perms.bigScreen && (
          <div className="space-y-4 rounded-3xl border border-[#EDE5D8] bg-[#193B32] p-6 text-[#FAF8F3]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#B99A61]">
                  Pantalla Gigante de Prueba
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold">
                  Abre la pantalla en otra pestaña y cambia lo que se proyecta
                </h2>
                <p className="mt-1 text-xs text-white/80">
                  1. Abre la invitación desde tu celular · 2. Abre la pantalla gigante en otro dispositivo · 3. Participa en las actividades · 4. Observa cómo se refleja al instante.
                </p>
              </div>
              <Link
                to={planCode === 'signature' ? '/demo/impresiona/pantalla' : `/demo/${def.slug}/screen`}
                target="_blank"
                className="inline-flex items-center gap-2 rounded-full bg-[#B99A61] px-5 py-2.5 text-xs font-bold text-[#193B32]"
              >
                <MonitorPlay className="h-4 w-4" />
                Abrir Pantalla Gigante
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(
                [
                  { k: 'welcome', l: 'Bienvenida' },
                  { k: 'photo_mosaic', l: 'Mosaico de Fotos' },
                  { k: 'audiovisual_mural', l: 'Mural Audiovisual' },
                  { k: 'guest_messages', l: 'Dedicatorias' },
                  { k: 'trivia', l: 'Preguntas en Vivo' },
                  { k: 'leaderboard', l: 'Tabla de Puntos' },
                  { k: 'raffle', l: 'Ruleta de Premios' },
                  { k: 'dj_poll', l: 'Cabina Musical' },
                  { k: 'countdown', l: 'Hora Loca (3 min)' },
                  { k: 'qr_display', l: 'Código QR para Fotos' },
                ] as Array<{ k: DemoLiveSceneKey; l: string }>
              ).map((item) => (
                <button
                  key={item.k}
                  type="button"
                  onClick={() =>
                    updateSession((prev) => ({
                      ...prev,
                      liveScene: item.k,
                      countdownEndsAt: item.k === 'countdown' ? Date.now() + 180_000 : prev.countdownEndsAt,
                    }))
                  }
                  className={`rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    session.liveScene === item.k
                      ? 'bg-[#B99A61] text-[#193B32] font-bold'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {item.l}
                </button>
              ))}
            </div>
          </div>
        )}

        {section === 'voice' && perms.voiceMemories && (
          <VoiceMemoriesSection
            demoMode
            honorees={def.config.honorees}
            defaultAuthorName={session.participantName}
            maxDurationSeconds={60}
          />
        )}

        {/* Llamado comercial discreto */}
        <section className="mt-10 rounded-3xl border border-[#EDE5D8] bg-[#FAF8F3] p-6 text-center text-[#202320] shadow-sm">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#826735]">
            ¿Te gustaría esta experiencia en tu celebración?
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <a
              href={whatsappDemoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#193B32] px-6 py-2.5 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#235044]"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#B99A61]" />
              Quiero una invitación como esta
            </a>
            <Link
              to={quoteLink}
              className="rounded-full border border-[#193B32]/30 bg-white px-5 py-2.5 text-xs font-semibold text-[#193B32] transition hover:bg-[#EDE5D8]/50"
            >
              Ver detalles del paquete
            </Link>
          </div>
        </section>
      </main>

      <EventAssistantWidget
        config={def.config}
        hasBottomNav
        onNavigateModule={(target) => {
          const map: Record<string, PortalSection> = {
            rsvp: 'rsvp',
            table: 'table',
            photos: 'photos',
            camera: 'photos',
            games: 'play',
            dj: 'dj',
            voice: 'voice',
            messages: 'messages',
          };
          setSection(map[target] ?? 'invitation');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <InvitationBottomNav
        activeSection={
          (section === 'invitation'
            ? 'home'
            : section === 'play'
              ? 'games'
              : section === 'photos'
                ? 'photos'
                : section) as IntegratedNavSection
        }
        navigation={{
          enabled: true,
          stage,
          modules: {
            photos: perms.liveGallery,
            camera: perms.photoBooth,
            games: perms.games,
            messages: perms.guestbook,
            voice: perms.voiceMemories,
            table: perms.tables,
            dj: perms.djBooth,
          },
        }}
        onSelectSection={(nav) => {
          const map: Record<IntegratedNavSection, PortalSection> = {
            home: 'invitation',
            photos: 'photos',
            camera: 'photos',
            games: 'play',
            messages: 'messages',
            voice: 'voice',
            table: 'table',
            dj: 'dj',
            rsvp: 'rsvp',
          };
          setSection(map[nav] ?? 'invitation');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
        </>
      )}
    </div>
  );
}
