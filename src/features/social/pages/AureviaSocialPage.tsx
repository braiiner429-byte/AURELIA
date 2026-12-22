/**
 * AureviaSocialPage — Red Social Privada, Temporal y Personalizada para Celebraciones.
 * Rutas: /social/:eventSlug y /demo/social
 * - Hereda automáticamente colores, tipografías, monograma, portada y marcos de la invitación.
 * - Reutiliza Aurevia Memories, Photo Live, dedicatorias, sesión de invitado y Storage privado.
 * - Navegación inferior Mobile-First: Inicio / Galería / Cámara / Mensajes / Perfil.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { SIGNATURE_DEMO } from '@/features/demo/signatureDemo';
import { BODA_VALERIA_SOCIAL_COVERS } from '@/features/demo/bodaValeriaMedia';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AureviaBrand, AureviaDiamond } from '@/components/brand';
import {
  ArrowLeft,
  BookHeart,
  Bookmark,
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Gamepad2,
  Heart,
  Home,
  Images,
  Lock,
  MessageCircle,
  MonitorPlay,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { AmbientGlow, GoldenDust } from '@/components/cinematic/LightingEffects';
import { resolveEventTheme } from '@/lib/resolveEventTheme';
import { SignatureCanvas } from '@/features/memories/components/SignatureCanvas';
import { PhotoBoothExperience } from '@/features/photo-live/components/PhotoBoothExperience';
import { isPhotoLiveAvailable } from '@/features/photo-live/availability';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { appendReturnTo, HOME_SECTION_ROUTES, resolveContextualReturn } from '@/lib/demoReturnNavigation';
import { usePageSeo } from '@/lib/seo';
import { StoriesRow, type GuestStoryGroup } from '../components/StoriesRow';
import { StoryViewer } from '../components/StoryViewer';
import { useUnifiedGuestSession } from '../guestSession';
import {
  addSocialComment,
  deleteSocialComment,
  listSocialDedications,
  listSocialFeed,
  publishSocialDedication,
  publishSocialPhoto,
  resolveSocialOriginalUrl,
  subscribeToSocialLocalChanges,
  toggleSocialReaction,
  useResolvedSocialEvent,
} from '../socialApi';
import { useSocialFavorites, useSocialSeenStories } from '../socialStorage';
import {
  DEFAULT_CELEBRATION_MOMENTS,
  extractMomentFromCaption,
  formatCaptionWithMoment,
  type CelebrationMomentConfig,
  type SocialDedicationItem,
  type SocialPhotoItem,
} from '../types';
import { subscribeToEventSocialChanges } from '@/features/memories/api/socialRealtime';

export type SocialTabId = 'inicio' | 'galeria' | 'camara' | 'mensajes' | 'perfil';
type GalleryFilterId = 'recent' | 'popular' | 'featured' | 'mine' | 'favorites';

const GALLERY_PAGE_SIZE = 18;

function formatRelativeTime(isoDate: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return 'Hace unos instantes';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `Hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `Hace ${days} d`;
  return new Date(isoDate).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
  });
}

function getCelebrationStatusLabel(eventDateIso: string | null, postAvailability: string): string {
  if (postAvailability === 'closed') return 'Álbum finalizado';
  if (postAvailability === 'read_only') return 'Recuerdos de la velada';
  if (!eventDateIso) return 'En celebración';
  const target = new Date(eventDateIso).getTime();
  if (Number.isNaN(target)) return 'En celebración';
  const diffHours = (target - Date.now()) / 3_600_000;
  if (diffHours > 18) return 'Próxima celebración';
  if (diffHours < -18) return 'Álbum de recuerdos abierto';
  return 'En celebración · En vivo';
}

const DEMO_INVITATION_ROUTES: Record<string, string> = {
  'valeria-alejandro': '/boda',
  'boda-valeria-alejandro': '/boda',
  'xv-isabella': '/xv',
  'cumpleanos-golden-night': '/cumpleanos',
  'baby-shower-emma': '/demo/baby-shower',
  'graduacion-valentina': '/demo/graduacion',
  'aurevia-business-summit-2027': '/demo/corporativo',
};

const DEMO_SCREEN_BY_SLUG: Record<string, string> = {
  'valeria-alejandro': '/boda/pantalla',
  'boda-valeria-alejandro': '/boda/pantalla',
  'xv-isabella': '/xv/pantalla',
  'cumpleanos-golden-night': '/cumpleanos/pantalla',
  'baby-shower-emma': '/demo/baby-shower-emma/screen',
  'graduacion-valentina': '/demo/graduacion/pantalla',
  'aurevia-business-summit-2027': '/demo/corporativo/pantalla',
};

export function AureviaSocialPage({
  initialTab,
  slugOverride,
  embeddedInDemo = false,
  demoPaletteOverride = false,
}: {
  initialTab?: SocialTabId;
  slugOverride?: string;
  embeddedInDemo?: boolean;
  demoPaletteOverride?: boolean;
} = {}) {
  const { eventSlug, slug: legacySlug } = useParams<{ eventSlug?: string; slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdminAuthorized } = useAuth();

  const resolvedSlug = slugOverride || eventSlug || legacySlug || 'valeria-alejandro';
  const resolution = useResolvedSocialEvent(resolvedSlug);
  const resolvedEvent = resolution.event;

  usePageSeo({
    title: resolvedEvent
      ? `${resolvedEvent.invitationConfig.honorees || resolvedEvent.title} · Aurevia Social`
      : 'Aurevia Social',
    noindex: true,
  });

  const urlTab = searchParams.get('tab') as SocialTabId | null;
  const guestParam = searchParams.get('guest');
  const tableParam = searchParams.get('table');

  const { identity, isIdentified, updateProfile } = useUnifiedGuestSession(resolvedSlug, {
    guestName: guestParam,
    tableLabel: tableParam,
  });

  const [tab, setTab] = useState<SocialTabId>(() => {
    if (urlTab && ['inicio', 'galeria', 'camara', 'mensajes', 'perfil'].includes(urlTab)) {
      return urlTab;
    }
    return initialTab ?? 'inicio';
  });

  useEffect(() => {
    if (urlTab && ['inicio', 'galeria', 'camara', 'mensajes', 'perfil'].includes(urlTab)) {
      setTab(urlTab);
    } else if (initialTab) {
      setTab(initialTab);
    }
  }, [initialTab, urlTab]);

  const selectTab = (next: SocialTabId) => {
    setTab(next);
    const params = new URLSearchParams(searchParams);
    if (next === 'inicio') params.delete('tab');
    else params.set('tab', next);
    setSearchParams(params, { replace: true });
  };

  // Estados de muro, galería paginada, momentos, lightbox, comentarios y dedicatorias
  const [wallItems, setWallItems] = useState<SocialPhotoItem[]>([]);
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilterId>('recent');
  const [galleryMomentFilter, setGalleryMomentFilter] = useState<string>('all');
  const [selectedMomentId, setSelectedMomentId] = useState<string | null>(null);
  const uploadingPhotoRef = useRef(false);
  const [galleryLimit, setGalleryLimit] = useState(GALLERY_PAGE_SIZE);
  const [galleryItems, setGalleryItems] = useState<SocialPhotoItem[]>([]);
  const [galleryTotal, setGalleryTotal] = useState(0);
  const [dedications, setDedications] = useState<SocialDedicationItem[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);

  const [expandedCommentsId, setExpandedCommentsId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentError, setCommentError] = useState<string | null>(null);

  // Lightbox a pantalla completa
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxHighResUrl, setLightboxHighResUrl] = useState<string | null>(null);

  // Registro ligero cuando aún no tiene nombre acreditado y desea interactuar
  const [identityPromptOpen, setIdentityPromptOpen] = useState(false);
  const [nameInput, setNameInput] = useState(identity.displayName);
  const [tableInput, setTableInput] = useState(identity.tableLabel);

  // Formulario de dedicatorias
  const [dedicationText, setDedicationText] = useState('');
  const [dedicationSig, setDedicationSig] = useState('');
  const [sigResetKey, setSigResetKey] = useState(0);
  const [dedicationNotice, setDedicationNotice] = useState<string | null>(null);
  const [submittingDedication, setSubmittingDedication] = useState(false);

  // Aviso tras subir foto desde Cámara
  const [uploadBanner, setUploadBanner] = useState<string | null>(null);

  // Historias vistas y colección privada de favoritas
  const eventScopeId = resolvedEvent?.id ?? resolvedSlug;
  const { seenIds, markPhotoSeen } = useSocialSeenStories(eventScopeId, identity.actorKey);
  const { favoriteIds, toggleFavorite } = useSocialFavorites(eventScopeId, identity.actorKey);
  const [storyViewerState, setStoryViewerState] = useState<{
    groups: GuestStoryGroup[];
    index: number;
  } | null>(null);

  // Aviso discreto si llegan nuevas publicaciones mientras el usuario lee abajo (evita saltos de scroll)
  const [newPhotosNotice, setNewPhotosNotice] = useState(false);
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [justLikedId, setJustLikedId] = useState<string | null>(null);
  const lastTopPhotoIdRef = useRef<string | null>(null);
  const loadedEventIdRef = useRef<string | null>(null);

  useEffect(() => {
    setNameInput(identity.displayName);
    setTableInput(identity.tableLabel);
  }, [identity.displayName, identity.tableLabel]);

  const refreshData = useCallback(async () => {
    if (!resolvedEvent) return;
    try {
      const [wallRes, galRes, dedRes] = await Promise.all([
        listSocialFeed({
          event: resolvedEvent,
          actorKey: identity.actorKey,
          actorName: identity.displayName,
          filter: 'recent',
          limit: 20,
          offset: 0,
        }),
        listSocialFeed({
          event: resolvedEvent,
          actorKey: identity.actorKey,
          actorName: identity.displayName,
          filter: galleryFilter === 'favorites' ? 'recent' : galleryFilter,
          limit: galleryFilter === 'favorites' ? 100 : galleryLimit,
          offset: 0,
        }),
        resolvedEvent.socialConfig.dedicationsEnabled
          ? listSocialDedications(resolvedEvent)
          : Promise.resolve([]),
      ]);
      const prevTopId = lastTopPhotoIdRef.current;
      const nextTopId = wallRes.items[0]?.id ?? null;
      if (
        prevTopId &&
        nextTopId &&
        prevTopId !== nextTopId &&
        typeof window !== 'undefined' &&
        window.scrollY > 360
      ) {
        setNewPhotosNotice(true);
      }
      lastTopPhotoIdRef.current = nextTopId;

      setWallItems(wallRes.items);
      setGalleryItems(galRes.items);
      setGalleryTotal(galRes.total);
      setDedications(dedRes);
      loadedEventIdRef.current = resolvedEvent.id;
    } finally {
      setLoadingFeed(false);
    }
  }, [galleryFilter, galleryLimit, identity.actorKey, identity.displayName, resolvedEvent]);

  useEffect(() => {
    if (resolution.status !== 'ready' || !resolvedEvent) return;
    // Solo mostrar skeleton inicial si aún no se ha cargado este evento (evita parpadeo al refrescar)
    if (loadedEventIdRef.current !== resolvedEvent.id) {
      setLoadingFeed(true);
    }
    void refreshData();
  }, [refreshData, resolution.status, resolvedEvent]);

  // Portada dinámica: alterna suavemente entre fotografías autorizadas cuando Inicio está visible
  useEffect(() => {
    if (tab !== 'inicio') return;
    const count = Math.min(
      4,
      wallItems.filter((p) => p.moderationStatus === 'approved' && Boolean(p.thumbUrl)).length,
    );
    if (count <= 1) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setHeroSlideIdx((prev) => (prev + 1) % count);
      }
    }, 5500);
    return () => window.clearInterval(timer);
  }, [tab, wallItems]);

  // Suscripción selectiva sin polling de imágenes (Sección 2 y 10: cero suscripciones cuando está desactivado)
  useEffect(() => {
    if (resolution.status !== 'ready' || !resolvedEvent) return;

    const unsubLocal = subscribeToSocialLocalChanges(resolvedEvent.slug, () => {
      void refreshData();
    });

    let cleanupRealtime: (() => void) | null = null;
    const isRemote =
      resolvedEvent.source === 'supabase_public' ||
      resolvedEvent.source === 'supabase_owner_draft';

    if (isRemote && isSupabaseConfigured) {
      cleanupRealtime = subscribeToEventSocialChanges(
        resolvedEvent.id,
        getSupabaseClient(),
        () => void refreshData(),
      );
    }

    return () => {
      unsubLocal();
      cleanupRealtime?.();
    };
  }, [refreshData, resolution.status, resolvedEvent]);

  const enabledMoments = useMemo<CelebrationMomentConfig[]>(() => {
    const raw = resolvedEvent?.socialConfig.moments;
    const base = raw && raw.length > 0 ? raw : DEFAULT_CELEBRATION_MOMENTS;
    return base
      .filter((m) => m.enabled && m.title.trim().length > 0)
      .slice()
      .sort((a, b) => a.order - b.order);
  }, [resolvedEvent?.socialConfig.moments]);

  const activeMoment = useMemo<CelebrationMomentConfig | null>(() => {
    return enabledMoments.find((m) => m.activeNow) ?? null;
  }, [enabledMoments]);

  useEffect(() => {
    if (activeMoment && selectedMomentId === null) {
      setSelectedMomentId(activeMoment.id);
    }
  }, [activeMoment, selectedMomentId]);

  const displayedGalleryItems = useMemo(() => {
    let base =
      galleryFilter === 'favorites'
        ? galleryItems.filter((item) => favoriteIds.has(item.id))
        : galleryItems;
    if (galleryMomentFilter !== 'all') {
      const targetLower = galleryMomentFilter.trim().toLowerCase();
      base = base.filter((item) => {
        const parsed = extractMomentFromCaption(item.caption);
        return (parsed.momentTitle ?? '').toLowerCase() === targetLower;
      });
    }
    return base;
  }, [favoriteIds, galleryFilter, galleryItems, galleryMomentFilter]);

  const favoritePhotos = useMemo(
    () => wallItems.filter((p) => favoriteIds.has(p.id)),
    [favoriteIds, wallItems],
  );

  // Resolución bajo demanda del archivo original únicamente al abrir una imagen en pantalla completa (Sección 4 y 10)
  const activeLightboxPool = tab === 'galeria' ? displayedGalleryItems : wallItems;
  const activeLightboxItem =
    lightboxIndex !== null ? activeLightboxPool[lightboxIndex] ?? null : null;

  useEffect(() => {
    let active = true;
    if (!activeLightboxItem || !resolvedEvent) {
      setLightboxHighResUrl(null);
      return;
    }
    setLightboxHighResUrl(activeLightboxItem.thumbUrl);
    void resolveSocialOriginalUrl(resolvedEvent, activeLightboxItem)
      .then((url) => {
        if (active && url) setLightboxHighResUrl(url);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [activeLightboxItem, resolvedEvent]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      else if (e.key === 'ArrowRight') {
        setLightboxIndex((i) =>
          i !== null && i + 1 < activeLightboxPool.length ? i + 1 : i,
        );
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) => (i !== null && i > 0 ? i - 1 : i));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeLightboxPool.length, lightboxIndex]);

  const themeTokens = useMemo(() => {
    const base = resolveEventTheme(resolvedEvent?.invitationConfig, resolvedEvent?.socialConfig);
    if (!demoPaletteOverride) return base;
    return {
      ...base,
      bg: '#F7F1E5',
      surface: '#FFFFFF',
      primary: '#193B32',
      secondary: '#E6EEE8',
      accent: '#C5A568',
      text: '#193B32',
      isDark: false,
      mutedText: 'rgba(25, 59, 50, 0.72)',
      hairline: 'rgba(197, 165, 104, 0.36)',
      headerBg: '#193B32',
      headerText: '#FFFFFF',
      ctaBg: '#193B32',
      ctaText: '#FFFFFF',
    };
  }, [demoPaletteOverride, resolvedEvent?.invitationConfig, resolvedEvent?.socialConfig]);

  const myPhotos = useMemo(() => {
    const norm = identity.displayName.trim().toLowerCase();
    return wallItems.filter(
      (p) =>
        p.authorKey === identity.actorKey ||
        (norm.length >= 2 && p.participantName.trim().toLowerCase() === norm),
    );
  }, [identity.actorKey, identity.displayName, wallItems]);

  const myDedications = useMemo(() => {
    const norm = identity.displayName.trim().toLowerCase();
    return dedications.filter(
      (d) =>
        d.authorKey === identity.actorKey ||
        (norm.length >= 2 && d.authorName.trim().toLowerCase() === norm),
    );
  }, [dedications, identity.actorKey, identity.displayName]);

  if (resolution.status === 'loading') {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#FAF8F3] px-6 text-center">
        <AureviaBrand variant="loader" tone="emerald" size="md" caption="Abriendo Aurevia Social…" />
      </div>
    );
  }

  if (resolution.status !== 'ready' || !resolvedEvent) {
    const title =
      resolution.status === 'social_disabled'
        ? 'Aurevia Social no habilitado'
        : resolution.status === 'not_published'
          ? 'Celebración en preparación'
          : 'Espacio social no encontrado';

    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#121715] px-6 text-center text-[#FAF8F3]">
        <Lock className="h-8 w-8 text-[#C5A059]" />
        <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.28em] text-[#C5A059]">
          Aurevia Social · Espacio Privado
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold">{title}</h1>
        <p className="mt-2 max-w-sm text-xs leading-relaxed text-white/75">
          {resolution.detailMessage ||
            'Verifica el enlace compartido en la invitación oficial de los anfitriones.'}
        </p>
        <Link
          to="/"
          className="mt-6 rounded-full border border-[#C5A059]/50 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#FAF8F3] hover:bg-white/10"
        >
          Volver al inicio
        </Link>
      </div>
    );
  }

  const { invitationConfig: inv, socialConfig: socialCfg } = resolvedEvent;
  const isReadOnly =
    socialCfg.postEventAvailability === 'read_only' ||
    socialCfg.postEventAvailability === 'closed';
  const canDownload = socialCfg.allowDownloads && inv.photoLive?.allowDownloads !== false;
  const canCapture = socialCfg.cameraEnabled && !isReadOnly &&
    isPhotoLiveAvailable(inv.photoLive, resolvedEvent.eventDate, inv.timezone);
  const celebrationStatus = getCelebrationStatusLabel(
    resolvedEvent.eventDate,
    socialCfg.postEventAvailability,
  );
  const heroCover =
    resolvedEvent.heroImageUrl || '/images/editorial/demo-wedding-cover.jpg';
  const isCommercialDemo =
    resolvedEvent.source === 'demo_catalog' || resolvedEvent.id === 'local-valeria-alejandro';
  const isSignatureDemo = resolvedEvent.slug === SIGNATURE_DEMO.slug && isCommercialDemo;
  const resolvedReturn = resolveContextualReturn(
    searchParams,
    HOME_SECTION_ROUTES.social,
  );
  const rawInvitationBackHref = isSignatureDemo
    ? SIGNATURE_DEMO.invitation
    : isCommercialDemo
      ? DEMO_INVITATION_ROUTES[resolvedEvent.slug] ?? '/boda'
      : resolvedEvent.source === 'local_isolated'
        ? `/local/invitacion/${resolvedEvent.slug}`
        : `/e/${resolvedEvent.slug}`;
  const invitationBackHref = isCommercialDemo
    ? appendReturnTo(rawInvitationBackHref, resolvedReturn.href)
    : rawInvitationBackHref;
  const demoPlayHref = appendReturnTo(
    isSignatureDemo ? SIGNATURE_DEMO.play : `/play/${resolvedEvent.slug}`,
    resolvedReturn.href,
  );
  const demoScreenHref = appendReturnTo(
    isSignatureDemo
      ? SIGNATURE_DEMO.live
      : DEMO_SCREEN_BY_SLUG[resolvedEvent.slug] ?? '/boda/pantalla',
    resolvedReturn.href,
  );

  const ensureGuestIdentified = (): boolean => {
    if (isIdentified) return true;
    if (isCommercialDemo) {
      updateProfile('Invitado de Prueba', 'Mesa 3 · Ejemplo');
      return true;
    }
    setIdentityPromptOpen(true);
    return false;
  };

  const handleHeartReaction = async (photo: SocialPhotoItem) => {
    if (!socialCfg.reactionsEnabled) return;
    const res = await toggleSocialReaction({
      event: resolvedEvent,
      mediaId: photo.id,
      actorKey: identity.actorKey,
      actorName: identity.displayName || 'Invitado',
    });
    const applyPatch = (list: SocialPhotoItem[]) =>
      list.map((p) =>
        p.id === photo.id
          ? { ...p, likedByMe: res.liked, reactionsCount: res.count }
          : p,
      );
    setWallItems(applyPatch);
    setGalleryItems(applyPatch);
  };

  const handleSubmitComment = async (mediaId: string) => {
    setCommentError(null);
    if (!ensureGuestIdentified()) return;
    const text = (commentDrafts[mediaId] ?? '').trim();
    if (!text) return;
    try {
      await addSocialComment({
        event: resolvedEvent,
        mediaId,
        authorKey: identity.actorKey,
        authorName: identity.displayName,
        body: text,
      });
      setCommentDrafts((prev) => ({ ...prev, [mediaId]: '' }));
      await refreshData();
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'No fue posible publicar el comentario.');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    await deleteSocialComment({
      event: resolvedEvent,
      commentId,
      actorKey: identity.actorKey,
      isAdmin: isAdminAuthorized,
    });
    await refreshData();
  };

  const handleDownloadPhoto = async (item: SocialPhotoItem) => {
    if (!canDownload) return;
    const url = await resolveSocialOriginalUrl(resolvedEvent, item);
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `aurevia-social-${resolvedEvent.slug}-${item.id.slice(-6)}.jpg`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  const handleSubmitDedication = async (e: FormEvent) => {
    e.preventDefault();
    setDedicationNotice(null);
    if (!ensureGuestIdentified()) return;
    if (dedicationText.trim().length < 3) {
      setDedicationNotice('Escribe un mensaje especial para los anfitriones.');
      return;
    }
    setSubmittingDedication(true);
    try {
      const res = await publishSocialDedication({
        event: resolvedEvent,
        authorKey: identity.actorKey,
        authorName: identity.displayName,
        tableLabel: identity.tableLabel,
        messageText: dedicationText.trim(),
        signatureDataUrl: dedicationSig || undefined,
      });
      setDedicationText('');
      setDedicationSig('');
      setSigResetKey((k) => k + 1);
      setDedicationNotice(
        res.moderationStatus === 'approved'
          ? 'Tu dedicatoria ya forma parte del recuerdo oficial.'
          : 'Dedicatoria recibida; será publicada tras revisión de los anfitriones.',
      );
      await refreshData();
    } finally {
      setSubmittingDedication(false);
    }
  };

  const navItems: Array<{
    id: SocialTabId;
    label: string;
    Icon: typeof Home;
    visible: boolean;
  }> = [
    { id: 'inicio', label: 'Inicio', Icon: Home, visible: true },
    { id: 'galeria', label: 'Galería', Icon: Images, visible: socialCfg.galleryEnabled },
    { id: 'camara', label: 'Cámara', Icon: Camera, visible: canCapture },
    { id: 'mensajes', label: 'Mensajes', Icon: BookHeart, visible: socialCfg.dedicationsEnabled },
    { id: 'perfil', label: 'Perfil', Icon: User, visible: true },
  ];

  const pauseAmbientInSocial =
    tab === 'camara' ||
    tab === 'mensajes' ||
    Boolean(storyViewerState) ||
    lightboxIndex !== null;

  return (
    <div
      className="relative min-h-[100dvh] pb-24"
      style={{
        backgroundColor: themeTokens.bg,
        color: themeTokens.text,
        fontFamily: themeTokens.fontBody,
      }}
    >
      {/* Atmósfera adaptativa heredada de la invitación (se atenúa/pausa en cámara, historias y dedicatorias) */}
      {themeTokens.ambientAnimationsEnabled && !pauseAmbientInSocial && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          <AmbientGlow
            color={`rgba(${themeTokens.lightingRgb}, ${
              themeTokens.motionIntensity === 'dazzling'
                ? 0.22
                : themeTokens.motionIntensity === 'subtle'
                  ? 0.1
                  : 0.16
            })`}
            position="top"
          />
          <GoldenDust
            density={
              themeTokens.motionIntensity === 'dazzling'
                ? 22
                : themeTokens.motionIntensity === 'subtle'
                  ? 8
                  : 14
            }
            color={themeTokens.lightingRgb}
          />
        </div>
      )}

      {/* Franja superior informativa en demostraciones comerciales (identifica datos simulados + acceso rápido) */}
      {isCommercialDemo && !embeddedInDemo && (
        <div
          className="relative z-10 border-b px-4 py-2 text-[11px]"
          style={{
            backgroundColor: themeTokens.headerBg,
            color: themeTokens.headerText,
            borderColor: themeTokens.hairline,
          }}
        >
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {resolvedReturn.requiresDocumentNavigation ? (
                <a
                  href={resolvedReturn.href}
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-semibold text-white hover:bg-white/20"
                >
                  <ArrowLeft className="h-3 w-3" style={{ color: themeTokens.accent }} />
                  <span>{resolvedReturn.label}</span>
                </a>
              ) : (
                <Link
                  to={resolvedReturn.href}
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-semibold text-white hover:bg-white/20"
                >
                  <ArrowLeft className="h-3 w-3" style={{ color: themeTokens.accent }} />
                  <span>{resolvedReturn.label}</span>
                </Link>
              )}
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em]"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  color: themeTokens.accent,
                }}
              >
                <Sparkles className="h-3 w-3" />
                Demostración · Datos simulados
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Link
                to={appendReturnTo(DEMO_INVITATION_ROUTES[resolvedEvent.slug] ?? '/boda', resolvedReturn.href)}
                className="rounded-full border border-white/20 bg-white/5 px-2.5 py-0.5 font-medium text-white/90 hover:bg-white/15"
              >
                Invitación
              </Link>
              <Link
                to={demoPlayHref}
                className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/5 px-2.5 py-0.5 font-medium text-white/90 hover:bg-white/15"
              >
                <Gamepad2 className="h-3 w-3" style={{ color: themeTokens.accent }} />
                <span>Play</span>
              </Link>
              <Link
                to={demoScreenHref}
                className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/5 px-2.5 py-0.5 font-medium text-white/90 hover:bg-white/15"
              >
                <MonitorPlay className="h-3 w-3" style={{ color: themeTokens.accent }} />
                <span>Pantalla 16:9</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Barra editorial superior discreta */}
      <header
        className="sticky top-0 z-30 border-b px-4 py-3 backdrop-blur-md"
        style={{
          backgroundColor: demoPaletteOverride
            ? 'rgba(247, 241, 229, 0.94)'
            : themeTokens.isDark
              ? 'rgba(14,18,16,0.88)'
              : 'rgba(250,248,243,0.9)',
          borderColor: themeTokens.hairline,
        }}
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {!embeddedInDemo && (
              <Link
                to={invitationBackHref}
                className="flex h-8 w-8 items-center justify-center rounded-full border transition hover:opacity-80"
                style={{ borderColor: themeTokens.hairline }}
                aria-label="Volver a la invitación"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
            )}
            <div>
              <p
                className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.26em]"
                style={{ color: themeTokens.accent }}
              >
                <AureviaDiamond behavior="static" size={10} />
                <span>Aurevia Social</span>
              </p>
              <p
                className="text-base font-semibold leading-tight"
                style={{ fontFamily: themeTokens.fontHeading }}
              >
                {inv.honorees || resolvedEvent.title}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIdentityPromptOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition"
            style={{
              borderColor: themeTokens.hairline,
              backgroundColor: themeTokens.surface,
            }}
          >
            <User className="h-3.5 w-3.5" style={{ color: themeTokens.accent }} />
            <span className="max-w-[125px] truncate">
              {isIdentified ? identity.displayName : 'Identificarme'}
            </span>
          </button>
        </div>
      </header>

      {uploadBanner && (
        <div className="mx-auto mt-3 max-w-3xl px-4">
          <div
            className="flex items-center justify-between rounded-2xl border px-4 py-2.5 text-xs font-medium"
            style={{
              borderColor: themeTokens.accent,
              backgroundColor: themeTokens.surface,
            }}
          >
            <span>{uploadBanner}</span>
            <button type="button" onClick={() => setUploadBanner(null)}>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-3xl px-4 pt-4">
        {/* ═══════════════════════════════════════════════════════════════════
         * 1. INICIO — PORTADA DINÁMICA + HISTORIAS + MURO SOCIAL PRIVADO
         * ═══════════════════════════════════════════════════════════════════ */}
        {tab === 'inicio' && (
          <div key="inicio" className="social-scene-enter space-y-6">
            {/* Portada Dinámica con Fotografías Autorizadas del Evento */}
            {(() => {
              const isBodaValeriaCovers =
                resolvedEvent.slug === 'boda-valeria-alejandro' ||
                resolvedEvent.slug === 'valeria-alejandro';
              const dynamicSlides = isBodaValeriaCovers
                ? BODA_VALERIA_SOCIAL_COVERS.map((item) => ({
                    src: item.src,
                    alt: item.alt,
                    objectPosition: item.panoramicFocus,
                  }))
                : wallItems
                    .filter((p) => p.moderationStatus === 'approved' && Boolean(p.thumbUrl))
                    .slice(0, 4)
                    .map((p) => ({
                      src: p.thumbUrl as string,
                      alt: inv.honorees || resolvedEvent.title,
                      objectPosition: '50% 35%',
                    }));
              const heroSlides =
                dynamicSlides.length > 0
                  ? dynamicSlides
                  : [{ src: heroCover, alt: inv.honorees || resolvedEvent.title, objectPosition: '50% 35%' }];
              const activeHeroIdx = heroSlideIdx % heroSlides.length;

              return (
                <section
                  className="relative overflow-hidden rounded-[30px] border shadow-[0_24px_60px_rgba(33,28,24,0.16)]"
                  style={{ borderColor: themeTokens.hairline }}
                >
                  <div className="relative min-h-[248px] w-full sm:min-h-[300px]">
                    {heroSlides.map((slide, slideIdx) => (
                      <img
                        key={`${slide.src}-${slideIdx}`}
                        src={slide.src}
                        alt={slide.alt}
                        onError={(e) => {
                          e.currentTarget.src = heroCover;
                        }}
                        style={{ objectPosition: slide.objectPosition }}
                        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                          slideIdx === activeHeroIdx ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                    ))}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#080808]/92 via-[#080808]/38 to-[#080808]/18" />

                    <div className="relative z-10 flex min-h-[248px] flex-col justify-between p-4 text-white sm:min-h-[300px] sm:p-6">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] backdrop-blur-md"
                            style={{
                              backgroundColor: 'rgba(15,20,18,0.62)',
                              color: themeTokens.accent,
                              border: `1px solid ${themeTokens.accent}66`,
                            }}
                          >
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            {celebrationStatus}
                          </span>

                          {socialCfg.liveProjectionEnabled && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/90 backdrop-blur-md">
                              <MonitorPlay className="h-3 w-3" style={{ color: themeTokens.accent }} aria-hidden="true" />
                              Live
                            </span>
                          )}
                        </div>

                        <span
                          className="shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold tracking-[0.2em] text-white backdrop-blur-md"
                          style={{
                            borderColor: 'rgba(255,255,255,0.34)',
                            backgroundColor: 'rgba(15,20,18,0.42)',
                            fontFamily: themeTokens.fontHeading,
                          }}
                        >
                          {inv.monogram || 'A · S'}
                        </span>
                      </div>

                      <div className="pt-6">
                        <p
                          className="text-[10px] font-semibold uppercase tracking-[0.26em]"
                          style={{ color: themeTokens.accent }}
                        >
                          {inv.title}
                        </p>
                        <h1
                          className="mt-1 text-2xl font-semibold leading-[1.08] sm:text-4xl"
                          style={{ fontFamily: themeTokens.fontHeading }}
                        >
                          {inv.honorees || resolvedEvent.title}
                        </h1>
                        <p className="mt-1.5 max-w-lg text-xs font-medium text-white/90 sm:text-sm">
                          {socialCfg.welcomeHeadline &&
                          socialCfg.welcomeHeadline.trim() !== 'Una celebración. Cientos de historias.'
                            ? socialCfg.welcomeHeadline
                            : 'Cada invitado guarda un ángulo distinto de esta noche.'}
                        </p>

                        {/* 3 acciones principales sin duplicados: Capturar (protagonista), Galería y Dedicatoria */}
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {canCapture && (
                              <button
                                type="button"
                                onClick={() => selectTab('camara')}
                                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border px-5 py-2 text-xs font-bold uppercase tracking-[0.16em] shadow-lg transition hover:brightness-105 active:scale-[0.98]"
                                style={{
                                  backgroundColor: demoPaletteOverride ? '#193B32' : themeTokens.accent,
                                  color: demoPaletteOverride ? '#FFFFFF' : '#211C18',
                                  borderColor: demoPaletteOverride ? '#C5A568' : 'transparent',
                                }}
                              >
                                <Camera
                                  className="h-4 w-4"
                                  style={demoPaletteOverride ? { color: '#C5A568' } : undefined}
                                  aria-hidden="true"
                                />
                                Capturar momento
                              </button>
                            )}
                            {socialCfg.galleryEnabled && (
                              <button
                                type="button"
                                onClick={() => selectTab('galeria')}
                                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/35 bg-white/12 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/22"
                              >
                                <Images className="h-3.5 w-3.5" aria-hidden="true" />
                                Galería ({galleryTotal})
                              </button>
                            )}
                            {socialCfg.dedicationsEnabled && (
                              <button
                                type="button"
                                onClick={() => selectTab('mensajes')}
                                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/35 bg-white/12 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/22"
                              >
                                <BookHeart className="h-3.5 w-3.5" aria-hidden="true" />
                                Dedicatoria
                              </button>
                            )}
                          </div>

                          {heroSlides.length > 1 && (
                            <div className="flex items-center gap-1.5" aria-label="Fotografías de portada">
                              {heroSlides.map((_, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  aria-label={`Ver fotografía ${idx + 1} de portada`}
                                  onClick={() => setHeroSlideIdx(idx)}
                                  className={`h-1.5 rounded-full transition-all ${
                                    idx === activeHeroIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/45'
                                  }`}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              );
            })()}

            {/* 5. HISTORIAS DE LOS INVITADOS (agrupadas por participante, sin categorías estáticas) */}
            {socialCfg.storiesEnabled !== false && (
              <StoriesRow
                photos={wallItems}
                seenIds={seenIds}
                canCapture={canCapture}
                onOpenCamera={() => selectTab('camara')}
                onOpenStory={(groups, index) => setStoryViewerState({ groups, index })}
                themeTokens={themeTokens}
              />
            )}

            {/* Llamada contextual cuando hay un Momento de la celebración activo */}
            {activeMoment && canCapture && (
              <section
                aria-label={`Momento activo: ${activeMoment.title}`}
                className="flex flex-col gap-3 rounded-3xl border p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5"
                style={{
                  backgroundColor: themeTokens.surface,
                  borderColor: `${themeTokens.accent}80`,
                }}
              >
                <div className="min-w-0">
                  <p
                    className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em]"
                    style={{ color: themeTokens.accent }}
                  >
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    Momento de la celebración
                  </p>
                  <h2
                    className="mt-0.5 text-xl font-semibold"
                    style={{ fontFamily: themeTokens.fontHeading }}
                  >
                    {activeMoment.title}
                  </h2>
                  {activeMoment.description && (
                    <p className="mt-0.5 text-xs leading-relaxed" style={{ color: themeTokens.mutedText }}>
                      {activeMoment.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMomentId(activeMoment.id);
                    selectTab('camara');
                  }}
                  className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-bold uppercase tracking-[0.16em] transition hover:brightness-105"
                  style={{
                    backgroundColor: themeTokens.primary,
                    color: '#FAF8F3',
                  }}
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  Captura este momento
                </button>
              </section>
            )}

            {newPhotosNotice && (
              <div className="sticky top-16 z-20 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setNewPhotosNotice(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-full px-4 py-1.5 text-xs font-semibold shadow-lg transition hover:opacity-95"
                  style={{
                    backgroundColor: themeTokens.primary,
                    color: '#FAF8F3',
                  }}
                >
                  Nuevas fotografías disponibles ↑
                </button>
              </div>
            )}

            {/* Muro Editorial de Publicaciones Autorizadas */}
            {socialCfg.wallEnabled && (
              <section className="space-y-5">
                <div className="flex items-end justify-between border-b pb-2.5" style={{ borderColor: themeTokens.hairline }}>
                  <div>
                    <p
                      className="text-[10px] font-bold uppercase tracking-[0.24em]"
                      style={{ color: themeTokens.accent }}
                    >
                      Muro de la Celebración
                    </p>
                    <h2
                      className="text-2xl font-semibold"
                      style={{ fontFamily: themeTokens.fontHeading }}
                    >
                      Momentos compartidos en vivo
                    </h2>
                  </div>
                </div>

                {loadingFeed ? (
                  <div className="space-y-4">
                    {[0, 1].map((n) => (
                      <div
                        key={n}
                        className="h-80 animate-pulse rounded-3xl"
                        style={{ backgroundColor: themeTokens.surface }}
                      />
                    ))}
                  </div>
                ) : wallItems.length === 0 ? (
                  <div
                    className="rounded-3xl border p-7 text-center sm:p-9"
                    style={{
                      backgroundColor: themeTokens.surface,
                      borderColor: themeTokens.hairline,
                    }}
                  >
                    <div
                      className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border"
                      style={{
                        borderColor: `${themeTokens.accent}66`,
                        color: themeTokens.accent,
                      }}
                    >
                      <Camera className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3
                      className="mt-3 text-2xl font-semibold"
                      style={{ fontFamily: themeTokens.fontHeading }}
                    >
                      Comparte el primer recuerdo
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed" style={{ color: themeTokens.mutedText }}>
                      Captura este momento con los marcos de la celebración o deja un mensaje especial para los protagonistas.
                    </p>
                    <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                      {canCapture && (
                        <button
                          type="button"
                          onClick={() => selectTab('camara')}
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-xs font-bold uppercase tracking-[0.16em]"
                          style={{
                            backgroundColor: themeTokens.primary,
                            color: '#FAF8F3',
                          }}
                        >
                          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                          Captura este momento
                        </button>
                      )}
                      {socialCfg.dedicationsEnabled && (
                        <button
                          type="button"
                          onClick={() => selectTab('mensajes')}
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold"
                          style={{
                            borderColor: themeTokens.hairline,
                            color: themeTokens.text,
                          }}
                        >
                          <BookHeart className="h-3.5 w-3.5" style={{ color: themeTokens.accent }} aria-hidden="true" />
                          Deja un mensaje
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {wallItems.map((post, idx) => {
                      const commentsOpen = expandedCommentsId === post.id;
                      return (
                        <article
                          key={post.id}
                          className="overflow-hidden rounded-[28px] border shadow-sm transition"
                          style={{
                            backgroundColor: themeTokens.surface,
                            borderColor: themeTokens.hairline,
                          }}
                        >
                          {/* Cabecera de publicación */}
                          <div className="flex items-center justify-between px-5 py-3.5">
                            <div>
                              <div className="flex items-center gap-2">
                                <span
                                  className="text-base font-semibold"
                                  style={{ fontFamily: themeTokens.fontHeading }}
                                >
                                  {post.participantName}
                                </span>
                                {post.tableLabel && (
                                  <span
                                    className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                                    style={{
                                      backgroundColor: `${themeTokens.accent}1F`,
                                      color: themeTokens.accent,
                                    }}
                                  >
                                    {post.tableLabel}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px]" style={{ color: themeTokens.mutedText }}>
                                {formatRelativeTime(post.createdAt)}
                                {post.source === 'play_four_moments' && post.missionTitle
                                  ? ` · ${post.missionTitle}`
                                  : ''}
                              </p>
                            </div>

                            {post.isFeatured && (
                              <span
                                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                                style={{
                                  backgroundColor: `${themeTokens.accent}24`,
                                  color: themeTokens.accent,
                                }}
                              >
                                <Sparkles className="h-3 w-3" />
                                Destacada
                              </span>
                            )}
                          </div>

                          {/* Fotografía optimizada con carga diferida */}
                          <button
                            type="button"
                            onClick={() => setLightboxIndex(idx)}
                            className="block w-full overflow-hidden bg-black/5 text-left"
                          >
                            {post.thumbUrl && (
                              <img
                                src={post.thumbUrl}
                                alt={post.caption || `Fotografía de ${post.participantName}`}
                                loading="lazy"
                                onError={(e) => {
                                  e.currentTarget.src = '/images/editorial/hero-celebration.jpg';
                                }}
                                className="max-h-[540px] w-full object-cover"
                              />
                            )}
                          </button>

                          {/* Acciones sociales y descripción */}
                          <div className="space-y-3 px-5 py-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                {socialCfg.reactionsEnabled && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setJustLikedId(post.id);
                                      window.setTimeout(() => setJustLikedId((id) => (id === post.id ? null : id)), 420);
                                      void handleHeartReaction(post);
                                    }}
                                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold transition active:scale-95"
                                    aria-label={post.likedByMe ? 'Retirar corazón' : 'Reaccionar con corazón'}
                                  >
                                    <Heart
                                      className={`h-5 w-5 transition ${
                                        post.likedByMe
                                          ? 'fill-rose-500 text-rose-500 scale-110'
                                          : ''
                                      } ${justLikedId === post.id ? 'social-heart-pop' : ''}`}
                                    />
                                    <span>{post.reactionsCount}</span>
                                  </button>
                                )}

                                {socialCfg.commentsEnabled && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedCommentsId(commentsOpen ? null : post.id)
                                    }
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold transition"
                                  >
                                    <MessageCircle className="h-5 w-5" />
                                    <span>{post.commentsCount}</span>
                                  </button>
                                )}
                              </div>

                              <div className="flex items-center gap-3">
                                {socialCfg.favoritesEnabled !== false && (
                                  <button
                                    type="button"
                                    onClick={() => toggleFavorite(post.id)}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium opacity-80 hover:opacity-100"
                                    aria-label={
                                      favoriteIds.has(post.id)
                                        ? 'Quitar de favoritos'
                                        : 'Guardar en favoritos'
                                    }
                                  >
                                    <Bookmark
                                      className={`h-4 w-4 ${
                                        favoriteIds.has(post.id) ? 'fill-current' : ''
                                      }`}
                                      style={
                                        favoriteIds.has(post.id)
                                          ? { color: themeTokens.accent }
                                          : undefined
                                      }
                                    />
                                  </button>
                                )}
                                {canDownload && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDownloadPhoto(post)}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium opacity-75 hover:opacity-100"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    Guardar
                                  </button>
                                )}
                              </div>
                            </div>

                            {post.caption && (
                              <p className="text-sm leading-relaxed">
                                <strong className="mr-1.5 font-semibold">
                                  {post.participantName}
                                </strong>
                                {post.caption}
                              </p>
                            )}

                            {/* Comentarios desplegables */}
                            {socialCfg.commentsEnabled && (commentsOpen || post.comments.length > 0) && (
                              <div
                                className="space-y-2 border-t pt-3"
                                style={{ borderColor: themeTokens.hairline }}
                              >
                                {(commentsOpen ? post.comments : post.comments.slice(-2)).map(
                                  (cmt) => {
                                    const canDelete =
                                      cmt.authorKey === identity.actorKey || isAdminAuthorized;
                                    return (
                                      <div
                                        key={cmt.id}
                                        className="flex items-start justify-between gap-2 text-xs"
                                      >
                                        <p className="leading-relaxed">
                                          <strong className="mr-1.5 font-semibold">
                                            {cmt.authorName}
                                          </strong>
                                          {cmt.body}
                                        </p>
                                        {canDelete && (
                                          <button
                                            type="button"
                                            onClick={() => void handleDeleteComment(cmt.id)}
                                            className="shrink-0 p-0.5 text-rose-500 opacity-75 hover:opacity-100"
                                            aria-label="Eliminar comentario"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    );
                                  },
                                )}

                                {post.comments.length > 2 && !commentsOpen && (
                                  <button
                                    type="button"
                                    onClick={() => setExpandedCommentsId(post.id)}
                                    className="text-[11px] font-medium underline opacity-70"
                                  >
                                    Ver los {post.comments.length} comentarios
                                  </button>
                                )}

                                {!isReadOnly && commentsOpen && (
                                  <div className="flex items-center gap-2 pt-1">
                                    <input
                                      type="text"
                                      maxLength={280}
                                      value={commentDrafts[post.id] ?? ''}
                                      onChange={(e) =>
                                        setCommentDrafts((prev) => ({
                                          ...prev,
                                          [post.id]: e.target.value,
                                        }))
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          void handleSubmitComment(post.id);
                                        }
                                      }}
                                      placeholder="Escribe un comentario cálido…"
                                      className="w-full rounded-full border bg-transparent px-3.5 py-2 text-xs outline-none"
                                      style={{ borderColor: themeTokens.hairline }}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => void handleSubmitComment(post.id)}
                                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                                      style={{
                                        backgroundColor: themeTokens.primary,
                                        color: '#FAF8F3',
                                      }}
                                      aria-label="Enviar comentario"
                                    >
                                      <Send className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                )}
                                {commentError && commentsOpen && (
                                  <p className="text-[11px] text-rose-500">{commentError}</p>
                                )}
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
         * 2. GALERÍA — MOSAICO FOTOGRÁFICO PROTAGONISTA
         * ═══════════════════════════════════════════════════════════════════ */}
        {tab === 'galeria' && socialCfg.galleryEnabled && (
          <div key="galeria" className="social-scene-enter space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.24em]"
                  style={{ color: themeTokens.accent }}
                >
                  Gran Galería Oficial
                </p>
                <h1
                  className="mt-0.5 text-3xl font-semibold"
                  style={{ fontFamily: themeTokens.fontHeading }}
                >
                  Recuerdos de la celebración
                </h1>
              </div>
              <span
                className="rounded-full border px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: themeTokens.surface,
                  borderColor: themeTokens.hairline,
                  color: themeTokens.mutedText,
                }}
              >
                {displayedGalleryItems.length} {displayedGalleryItems.length === 1 ? 'foto' : 'fotos'}
              </span>
            </div>

            {/* Filtros editoriales */}
            <div className="play-no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              {(
                [
                  { id: 'recent', label: 'Recientes', visible: true },
                  { id: 'popular', label: 'Populares', visible: true },
                  { id: 'featured', label: 'Destacadas', visible: true },
                  { id: 'mine', label: 'Mis fotografías', visible: true },
                  {
                    id: 'favorites',
                    label: 'Favoritas',
                    visible: socialCfg.favoritesEnabled !== false,
                  },
                ] as const
              )
                .filter((f) => f.visible)
                .map((f) => {
                  const active = galleryFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setGalleryFilter(f.id);
                        setGalleryLimit(GALLERY_PAGE_SIZE);
                      }}
                      className="min-h-[38px] shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition"
                      style={{
                        backgroundColor: active ? themeTokens.accent : themeTokens.surface,
                        color: active ? '#211C18' : themeTokens.text,
                        borderColor: active ? themeTokens.accent : themeTokens.hairline,
                      }}
                    >
                      {f.label}
                    </button>
                  );
                })}
            </div>

            {/* Filtro por Momentos de la celebración */}
            {enabledMoments.length > 0 && (
              <div className="play-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setGalleryMomentFilter('all')}
                  className="min-h-[34px] shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold transition"
                  style={{
                    backgroundColor:
                      galleryMomentFilter === 'all' ? `${themeTokens.accent}24` : themeTokens.surface,
                    color: galleryMomentFilter === 'all' ? themeTokens.primary : themeTokens.mutedText,
                    borderColor:
                      galleryMomentFilter === 'all' ? themeTokens.accent : themeTokens.hairline,
                  }}
                >
                  Todos los momentos
                </button>
                {enabledMoments.map((m) => {
                  const active = galleryMomentFilter === m.title;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setGalleryMomentFilter(active ? 'all' : m.title)}
                      className="min-h-[34px] shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold transition"
                      style={{
                        backgroundColor: active ? `${themeTokens.accent}24` : themeTokens.surface,
                        color: active ? themeTokens.primary : themeTokens.mutedText,
                        borderColor: active ? themeTokens.accent : themeTokens.hairline,
                      }}
                    >
                      {m.title}
                    </button>
                  );
                })}
              </div>
            )}

            {displayedGalleryItems.length === 0 ? (
              <div
                className="rounded-3xl border p-8 text-center"
                style={{
                  backgroundColor: themeTokens.surface,
                  borderColor: themeTokens.hairline,
                  color: themeTokens.mutedText,
                }}
              >
                <Camera className="mx-auto h-6 w-6" style={{ color: themeTokens.accent }} aria-hidden="true" />
                <p className="mt-2.5 text-sm font-semibold" style={{ color: themeTokens.text }}>
                  {galleryMomentFilter !== 'all'
                    ? `Aún no hay fotografías en «${galleryMomentFilter}»`
                    : galleryFilter === 'mine'
                      ? 'Aún no aparecen fotografías asociadas a tu nombre'
                      : galleryFilter === 'favorites'
                        ? 'Aún no has guardado fotografías en favoritas'
                        : 'Comparte el primer recuerdo de esta celebración'}
                </p>
                <p className="mx-auto mt-1 max-w-xs text-xs">
                  Captura este momento desde la cámara o selecciona una fotografía de tu galería.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {canCapture && (
                    <button
                      type="button"
                      onClick={() => {
                        const match = enabledMoments.find((m) => m.title === galleryMomentFilter);
                        if (match) setSelectedMomentId(match.id);
                        selectTab('camara');
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider"
                      style={{
                        backgroundColor: themeTokens.primary,
                        color: '#FAF8F3',
                      }}
                    >
                      <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                      Capturar fotografía
                    </button>
                  )}
                  {galleryMomentFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setGalleryMomentFilter('all')}
                      className="inline-flex min-h-[38px] items-center rounded-full border px-4 py-1.5 text-xs font-semibold"
                      style={{
                        borderColor: themeTokens.hairline,
                        color: themeTokens.text,
                      }}
                    >
                      Ver todos los momentos
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Mosaico fotográfico dinámico: protagonistas en 2 columnas móvil y 3-4 en escritorio */}
                <div className="grid grid-flow-dense grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
                  {displayedGalleryItems.map((item, idx) => {
                    const isLeadTile =
                      displayedGalleryItems.length >= 3 && idx % 5 === 0;
                    return (
                    <div
                      key={item.id}
                      className={`group relative overflow-hidden rounded-2xl border shadow-sm transition hover:shadow-md ${
                        isLeadTile ? 'col-span-2 sm:col-span-2 sm:row-span-2' : ''
                      }`}
                      style={{
                        backgroundColor: themeTokens.surface,
                        borderColor: themeTokens.hairline,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        className={`block w-full overflow-hidden text-left ${
                          isLeadTile ? 'aspect-[16/10] sm:h-full sm:min-h-[280px]' : 'aspect-[4/5]'
                        }`}
                      >
                        {item.thumbUrl && (
                          <img
                            src={item.thumbUrl}
                            alt={item.caption || item.participantName}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.src = '/images/editorial/hero-celebration.jpg';
                            }}
                            className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                          />
                        )}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
                        />
                      </button>

                      <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                        {item.isFeatured && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider shadow"
                            style={{
                              backgroundColor: themeTokens.accent,
                              color: '#211C18',
                            }}
                          >
                            ★ Destacada
                          </span>
                        )}
                        {item.allowBigScreen && socialCfg.liveProjectionEnabled && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
                            <MonitorPlay className="h-2.5 w-2.5" style={{ color: themeTokens.accent }} aria-hidden="true" />
                            Live
                          </span>
                        )}
                      </div>

                      <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-2 px-3 py-2.5 text-xs text-white">
                        <span className="truncate font-medium drop-shadow-sm">{item.participantName}</span>
                        <div className="flex shrink-0 items-center gap-2">
                          {socialCfg.favoritesEnabled !== false && (
                            <button
                              type="button"
                              onClick={() => toggleFavorite(item.id)}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/35 backdrop-blur-sm transition hover:bg-black/55"
                              aria-label="Guardar en favoritas"
                            >
                              <Bookmark
                                className={`h-3.5 w-3.5 ${
                                  favoriteIds.has(item.id) ? 'fill-current' : ''
                                }`}
                                style={
                                  favoriteIds.has(item.id)
                                    ? { color: themeTokens.accent }
                                    : undefined
                                }
                              />
                            </button>
                          )}
                          {socialCfg.reactionsEnabled && (
                            <button
                              type="button"
                              onClick={() => void handleHeartReaction(item)}
                              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-black/35 px-2 font-semibold backdrop-blur-sm transition hover:bg-black/55"
                              aria-label={item.likedByMe ? 'Retirar corazón' : 'Reaccionar con corazón'}
                            >
                              <Heart
                                className={`h-3.5 w-3.5 ${
                                  item.likedByMe ? 'fill-rose-500 text-rose-500' : ''
                                }`}
                              />
                              <span>{item.reactionsCount}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    );
                  })}
                </div>

                {galleryFilter !== 'favorites' && galleryItems.length < galleryTotal && (
                  <div className="flex justify-center pt-3">
                    <button
                      type="button"
                      onClick={() => setGalleryLimit((n) => n + GALLERY_PAGE_SIZE)}
                      className="rounded-full border px-6 py-2.5 text-xs font-bold uppercase tracking-[0.18em] transition hover:opacity-85"
                      style={{
                        borderColor: themeTokens.accent,
                        backgroundColor: themeTokens.surface,
                      }}
                    >
                      Cargar más fotografías ({galleryItems.length} de {galleryTotal})
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
         * 3. CÁMARA — REUTILIZA PHOTO LIVE (SIN ALTERAR RASGOS FÍSICOS)
         * ═══════════════════════════════════════════════════════════════════ */}
        {tab === 'camara' && !canCapture && (
          <p role="status" className="rounded-2xl border p-5 text-sm" style={{ borderColor: themeTokens.hairline }}>La cámara no está disponible en este momento.</p>
        )}
        {tab === 'camara' && canCapture && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.24em]"
                  style={{ color: themeTokens.accent }}
                >
                  Cabina Photo Live Integrada
                </p>
                <h1
                  className="text-2xl font-semibold"
                  style={{ fontFamily: themeTokens.fontHeading }}
                >
                  Captura o selecciona tu fotografía
                </h1>
              </div>
              {!isIdentified && (
                <button
                  type="button"
                  onClick={() => setIdentityPromptOpen(true)}
                  className="rounded-full border px-3 py-1 text-[11px] font-semibold"
                  style={{ borderColor: themeTokens.accent }}
                >
                  Indicar mi nombre
                </button>
              )}
            </div>

            {/* Selector opcional de Momento de la celebración al capturar o subir */}
            {enabledMoments.length > 0 && (
              <div
                className="rounded-2xl border p-3"
                style={{
                  backgroundColor: themeTokens.surface,
                  borderColor: themeTokens.hairline,
                }}
              >
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.2em]"
                  style={{ color: themeTokens.accent }}
                >
                  Asociar a un momento (opcional)
                </p>
                <div className="play-no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedMomentId(null)}
                    className="min-h-[32px] shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold transition"
                    style={{
                      backgroundColor:
                        selectedMomentId === null ? themeTokens.accent : 'transparent',
                      color: selectedMomentId === null ? '#211C18' : themeTokens.text,
                      borderColor:
                        selectedMomentId === null ? themeTokens.accent : themeTokens.hairline,
                    }}
                  >
                    Libre
                  </button>
                  {enabledMoments.map((m) => {
                    const active = selectedMomentId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedMomentId(active ? null : m.id)}
                        className="min-h-[32px] shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold transition"
                        style={{
                          backgroundColor: active ? themeTokens.accent : 'transparent',
                          color: active ? '#211C18' : themeTokens.text,
                          borderColor: active ? themeTokens.accent : themeTokens.hairline,
                        }}
                      >
                        {m.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <PhotoBoothExperience
              slug={resolvedEvent.slug}
              eventType={inv.eventType}
              honorees={inv.honorees || resolvedEvent.title}
              monogram={inv.monogram}
              subtitleDate={
                resolvedEvent.eventDate
                  ? new Date(resolvedEvent.eventDate).toLocaleDateString('es-CO', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })
                  : undefined
              }
              theme={{
                primaryColor: themeTokens.primary,
                accentColor: themeTokens.accent,
              }}
              customFrames={inv.photoLive?.frames}
              signedFrameUrls={resolvedEvent.signedFrameUrls}
              allowDownloads={canDownload}
              moderationRequired={socialCfg.moderationRequired}
              allowFileFallback={inv.photoLive?.allowFileFallback !== false}
              mobileFullscreen
              onClose={() => selectTab('inicio')}
              onOpenGallery={() => selectTab('galeria')}
              headerExtra={
                enabledMoments.length > 0 ? (
                  <div className="play-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 md:hidden">
                    <button
                      type="button"
                      onClick={() => setSelectedMomentId(null)}
                      className={`min-h-[28px] shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition ${
                        selectedMomentId === null
                          ? 'border-[#D9B66F] bg-[#D9B66F] text-[#141210]'
                          : 'border-white/20 bg-white/5 text-white/80'
                      }`}
                    >
                      Libre
                    </button>
                    {enabledMoments.map((m) => {
                      const active = selectedMomentId === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMomentId(active ? null : m.id)}
                          className={`min-h-[28px] shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition ${
                            active
                              ? 'border-[#D9B66F] bg-[#D9B66F] text-[#141210]'
                              : 'border-white/20 bg-white/5 text-white/80'
                          }`}
                        >
                          {m.title}
                        </button>
                      );
                    })}
                  </div>
                ) : undefined
              }
              onUploadReadyPhoto={async (composed, caption, frame, onProgress) => {
                if (uploadingPhotoRef.current) return;
                uploadingPhotoRef.current = true;
                try {
                  const guestName = identity.displayName.trim() || 'Invitado';
                  const chosenMoment = enabledMoments.find((m) => m.id === selectedMomentId);
                  const enrichedCaption = formatCaptionWithMoment(caption, chosenMoment?.title);
                  const res = await publishSocialPhoto({
                    event: resolvedEvent,
                    file: composed.finalFile,
                    caption: enrichedCaption,
                    participantName: guestName,
                    actorKey: identity.actorKey,
                    tableLabel: identity.tableLabel,
                    frameId: frame?.id ?? null,
                    source: 'camera',
                    onProgress,
                  });
                  await refreshData();
                  setUploadBanner(
                    res.moderationStatus === 'approved'
                      ? '¡Tu fotografía ya está publicada en el muro y en la gran galería!'
                      : 'Fotografía recibida correctamente; se publicará tras la aprobación de los anfitriones.',
                  );
                  selectTab('inicio');
                } finally {
                  uploadingPhotoRef.current = false;
                }
              }}
            />
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
         * 4. MENSAJES — LIBRO EDITORIAL DE DEDICATORIAS
         * ═══════════════════════════════════════════════════════════════════ */}
        {tab === 'mensajes' && socialCfg.dedicationsEnabled && (
          <div className="space-y-6">
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.24em]"
                style={{ color: themeTokens.accent }}
              >
                Libro de Dedicatorias
              </p>
              <h1
                className="text-3xl font-semibold"
                style={{ fontFamily: themeTokens.fontHeading }}
              >
                Palabras que se quedan
              </h1>
            </div>

            {!isReadOnly && (
              <form
                onSubmit={(e) => void handleSubmitDedication(e)}
                className="space-y-4 rounded-[28px] border p-5 shadow-sm"
                style={{
                  backgroundColor: themeTokens.surface,
                  borderColor: themeTokens.hairline,
                }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span>
                    Firmando como:{' '}
                    <strong>{isIdentified ? identity.displayName : 'Invitado (toca para editar)'}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIdentityPromptOpen(true)}
                    className="font-semibold underline"
                    style={{ color: themeTokens.accent }}
                  >
                    Cambiar nombre
                  </button>
                </div>

                <textarea
                  rows={3}
                  maxLength={600}
                  value={dedicationText}
                  onChange={(e) => setDedicationText(e.target.value)}
                  placeholder={`Escribe tus mejores deseos para ${inv.honorees || resolvedEvent.title}…`}
                  className="w-full rounded-2xl border bg-transparent p-3.5 text-sm outline-none"
                  style={{ borderColor: themeTokens.hairline }}
                />

                <SignatureCanvas key={sigResetKey} onChange={setDedicationSig} />

                {dedicationNotice && (
                  <p className="text-xs font-medium" style={{ color: themeTokens.accent }}>
                    {dedicationNotice}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submittingDedication}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full py-3 text-xs font-bold uppercase tracking-[0.2em] transition disabled:opacity-50"
                  style={{
                    backgroundColor: themeTokens.primary,
                    color: '#FAF8F3',
                  }}
                >
                  <Send className="h-3.5 w-3.5" />
                  {submittingDedication ? 'Publicando…' : 'Compartir dedicatoria'}
                </button>
              </form>
            )}

            {dedications.length === 0 ? (
              <div
                className="rounded-[28px] border p-10 text-center"
                style={{
                  backgroundColor: themeTokens.surface,
                  borderColor: themeTokens.hairline,
                }}
              >
                <BookHeart className="mx-auto h-7 w-7" style={{ color: themeTokens.accent }} aria-hidden="true" />
                <h2
                  className="mt-3 text-2xl font-semibold"
                  style={{ fontFamily: themeTokens.fontHeading }}
                >
                  Las primeras palabras para recordar
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed" style={{ color: themeTokens.mutedText }}>
                  Aún no hay dedicatorias publicadas. Deja un mensaje especial para {inv.honorees || resolvedEvent.title}.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {dedications.map((ded) => (
                  <article
                    key={ded.id}
                    className="flex flex-col justify-between rounded-[26px] border p-6 shadow-sm"
                    style={{
                      backgroundColor: themeTokens.surface,
                      borderColor: ded.isFeatured ? themeTokens.accent : themeTokens.hairline,
                    }}
                  >
                    <div>
                      <p
                        className="text-lg leading-relaxed italic"
                        style={{ fontFamily: themeTokens.fontHeading }}
                      >
                        “{ded.messageText}”
                      </p>
                      {ded.signatureDataUrl && (
                        <img
                          src={ded.signatureDataUrl}
                          alt={`Firma de ${ded.authorName}`}
                          className="mt-3 max-h-14 object-contain"
                        />
                      )}
                    </div>
                    <div
                      className="mt-4 flex items-center justify-between border-t pt-3 text-xs"
                      style={{ borderColor: themeTokens.hairline }}
                    >
                      <span className="font-semibold">{ded.authorName}</span>
                      <span style={{ color: themeTokens.mutedText }}>
                        {formatRelativeTime(ded.createdAt)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
         * 5. PERFIL — RECUERDOS PERSONALES DEL INVITADO (SIN SEGUIDORES NI DMS)
         * ═══════════════════════════════════════════════════════════════════ */}
        {tab === 'perfil' && (
          <div className="space-y-6">
            <section
              className="rounded-[28px] border p-6 shadow-sm"
              style={{
                backgroundColor: themeTokens.surface,
                borderColor: themeTokens.hairline,
              }}
            >
              <p
                className="text-[10px] font-bold uppercase tracking-[0.24em]"
                style={{ color: themeTokens.accent }}
              >
                Tu Pase en esta Celebración
              </p>
              <h1
                className="mt-1 text-3xl font-semibold"
                style={{ fontFamily: themeTokens.fontHeading }}
              >
                {isIdentified ? identity.displayName : 'Invitado de Honor'}
              </h1>
              {identity.tableLabel && (
                <p className="mt-0.5 text-xs" style={{ color: themeTokens.mutedText }}>
                  {identity.tableLabel}
                </p>
              )}

              <div className="mt-5 grid grid-cols-4 gap-2 text-center">
                <div
                  className="rounded-2xl border p-3"
                  style={{ borderColor: themeTokens.hairline }}
                >
                  <p
                    className="text-2xl font-semibold"
                    style={{ fontFamily: themeTokens.fontHeading }}
                  >
                    {myPhotos.length}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider opacity-70">Fotos</p>
                </div>
                <div
                  className="rounded-2xl border p-3"
                  style={{ borderColor: themeTokens.hairline }}
                >
                  <p
                    className="text-2xl font-semibold"
                    style={{ fontFamily: themeTokens.fontHeading }}
                  >
                    {favoritePhotos.length}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider opacity-70">Favoritas</p>
                </div>
                <div
                  className="rounded-2xl border p-3"
                  style={{ borderColor: themeTokens.hairline }}
                >
                  <p
                    className="text-2xl font-semibold"
                    style={{ fontFamily: themeTokens.fontHeading }}
                  >
                    {myDedications.length}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider opacity-70">Mensajes</p>
                </div>
                <div
                  className="rounded-2xl border p-3"
                  style={{ borderColor: themeTokens.hairline }}
                >
                  <p
                    className="text-2xl font-semibold"
                    style={{ fontFamily: themeTokens.fontHeading }}
                  >
                    {myPhotos.reduce((acc, p) => acc + p.reactionsCount, 0)}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider opacity-70">Corazones</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIdentityPromptOpen(true)}
                className="mt-5 rounded-full border px-4 py-2 text-xs font-semibold"
                style={{ borderColor: themeTokens.accent }}
              >
                Editar nombre visible o mesa
              </button>
            </section>

            {/* Mis fotografías */}
            <section className="space-y-3">
              <h2
                className="text-2xl font-semibold"
                style={{ fontFamily: themeTokens.fontHeading }}
              >
                Mis fotografías compartidas
              </h2>
              {myPhotos.length === 0 ? (
                <p className="text-xs" style={{ color: themeTokens.mutedText }}>
                  Aún no has compartido fotografías desde este dispositivo.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {myPhotos.map((p) => (
                    <div
                      key={p.id}
                      className="overflow-hidden rounded-2xl border"
                      style={{
                        backgroundColor: themeTokens.surface,
                        borderColor: themeTokens.hairline,
                      }}
                    >
                      {p.thumbUrl && (
                        <img
                          src={p.thumbUrl}
                          alt={p.caption || p.participantName}
                          loading="lazy"
                          className="aspect-square w-full object-cover"
                        />
                      )}
                      {canDownload && (
                        <button
                          type="button"
                          onClick={() => void handleDownloadPhoto(p)}
                          className="flex w-full items-center justify-center gap-1.5 py-2 text-[11px] font-semibold"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Descargar recuerdo
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
            {/* Colección privada de favoritas */}
            {socialCfg.favoritesEnabled !== false && favoritePhotos.length > 0 && (
              <section className="space-y-3">
                <h2
                  className="text-2xl font-semibold"
                  style={{ fontFamily: themeTokens.fontHeading }}
                >
                  Mis recuerdos favoritos
                </h2>
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {favoritePhotos.map((p) => (
                    <div
                      key={p.id}
                      className="overflow-hidden rounded-2xl border"
                      style={{
                        backgroundColor: themeTokens.surface,
                        borderColor: themeTokens.hairline,
                      }}
                    >
                      {p.thumbUrl && (
                        <img
                          src={p.thumbUrl}
                          alt={p.caption || p.participantName}
                          loading="lazy"
                          className="aspect-square w-full object-cover"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* VISOR A PANTALLA COMPLETA CON NAVEGACIÓN ENTRE IMÁGENES */}
      {activeLightboxItem && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Fotografía de ${activeLightboxItem.participantName}`}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-black/95 p-4 text-white backdrop-blur-md"
          onClick={() => setLightboxIndex(null)}
        >
          <div className="flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
            <div>
              <p className="text-sm font-semibold">{activeLightboxItem.participantName}</p>
              <p className="text-[11px] text-white/65">
                {formatRelativeTime(activeLightboxItem.createdAt)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {canDownload && (
                <button
                  type="button"
                  onClick={() => void handleDownloadPhoto(activeLightboxItem)}
                  className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold hover:bg-white/25"
                >
                  <Download className="inline h-3.5 w-3.5 mr-1" />
                  Descargar
                </button>
              )}
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="rounded-full bg-white/15 p-2 hover:bg-white/25"
                aria-label="Cerrar visor"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            className="relative my-auto flex max-h-[72vh] items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {lightboxIndex > 0 && (
              <button
                type="button"
                onClick={() => setLightboxIndex((i) => (i !== null && i > 0 ? i - 1 : i))}
                className="absolute left-1 z-10 rounded-full bg-black/60 p-2.5 text-white hover:bg-black"
                aria-label="Imagen anterior"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            {lightboxHighResUrl && (
              <img
                src={lightboxHighResUrl}
                alt={activeLightboxItem.caption || activeLightboxItem.participantName}
                className="max-h-[72vh] max-w-full rounded-2xl object-contain"
              />
            )}

            {lightboxIndex + 1 < activeLightboxPool.length && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((i) =>
                    i !== null && i + 1 < activeLightboxPool.length ? i + 1 : i,
                  )
                }
                className="absolute right-1 z-10 rounded-full bg-black/60 p-2.5 text-white hover:bg-black"
                aria-label="Siguiente imagen"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          <div
            className="mx-auto flex w-full max-w-xl items-center justify-between gap-4 pb-2"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="truncate text-xs text-white/85">{activeLightboxItem.caption}</p>
            <div className="flex shrink-0 items-center gap-2">
              {socialCfg.favoritesEnabled !== false && (
                <button
                  type="button"
                  onClick={() => toggleFavorite(activeLightboxItem.id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-3.5 py-2 text-xs font-semibold"
                  aria-label="Guardar en favoritas"
                >
                  <Bookmark
                    className={`h-4 w-4 ${
                      favoriteIds.has(activeLightboxItem.id)
                        ? 'fill-amber-300 text-amber-300'
                        : ''
                    }`}
                  />
                </button>
              )}
              {socialCfg.reactionsEnabled && (
                <button
                  type="button"
                  onClick={() => void handleHeartReaction(activeLightboxItem)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      activeLightboxItem.likedByMe ? 'fill-rose-500 text-rose-500' : ''
                    }`}
                  />
                  <span>{activeLightboxItem.reactionsCount}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VISOR INMERSIVO DE HISTORIAS */}
      {storyViewerState && (
        <StoryViewer
          event={resolvedEvent}
          groups={storyViewerState.groups}
          initialGroupIndex={storyViewerState.index}
          reactionsEnabled={socialCfg.reactionsEnabled}
          favoritesEnabled={socialCfg.favoritesEnabled !== false}
          favoriteIds={favoriteIds}
          onMarkSeen={markPhotoSeen}
          onToggleHeart={handleHeartReaction}
          onToggleFavorite={toggleFavorite}
          onClose={() => setStoryViewerState(null)}
          formatTime={formatRelativeTime}
          accentColor={themeTokens.accent}
        />
      )}

      {/* MODAL DE IDENTIDAD UNIFICADA (SIN REGISTRO DUPLICADO SI YA VIENE DE INVITACIÓN O PLAY) */}
      {identityPromptOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setIdentityPromptOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-[28px] border p-6 shadow-2xl"
            style={{
              backgroundColor: themeTokens.surface,
              borderColor: themeTokens.accent,
              color: themeTokens.text,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <p
              className="text-[10px] font-bold uppercase tracking-[0.24em]"
              style={{ color: themeTokens.accent }}
            >
              Acreditación de Invitado
            </p>
            <h3
              className="mt-1 text-2xl font-semibold"
              style={{ fontFamily: themeTokens.fontHeading }}
            >
              Tu nombre en la celebración
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold opacity-80">Nombre visible *</label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Ej. Valeria Gómez"
                  className="mt-1 w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm outline-none"
                  style={{ borderColor: themeTokens.hairline }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold opacity-80">
                  Mesa o grupo (opcional)
                </label>
                <input
                  type="text"
                  value={tableInput}
                  onChange={(e) => setTableInput(e.target.value)}
                  placeholder="Ej. Mesa 5"
                  className="mt-1 w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm outline-none"
                  style={{ borderColor: themeTokens.hairline }}
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIdentityPromptOpen(false)}
                className="rounded-full border px-4 py-2 text-xs font-semibold"
                style={{ borderColor: themeTokens.hairline }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (nameInput.trim().length < 2) return;
                  updateProfile(nameInput.trim(), tableInput.trim());
                  setIdentityPromptOpen(false);
                }}
                className="rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: themeTokens.primary,
                  color: '#FAF8F3',
                }}
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NAVEGACIÓN INFERIOR MOBILE-FIRST: INICIO / GALERÍA / CÁMARA / MENSAJES / PERFIL */}
      <nav
        aria-label="Navegación Aurevia Social"
        className="aurevia-bottom-nav"
      >
        <div className="flex items-center justify-around gap-1">
          {navItems
            .filter((n) => n.visible)
            .map(({ id, label, Icon }) => {
              const active = tab === id;
              const isCenterCamera = id === 'camara';
              if (isCenterCamera) {
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectTab(id)}
                    aria-current={active ? 'page' : undefined}
                    className="-mt-4 flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-full px-4 py-2 text-[10px] font-bold shadow-[0_12px_28px_rgba(25,59,50,0.28)] transition active:scale-95"
                    style={{
                      backgroundColor: demoPaletteOverride
                        ? active
                          ? '#C5A568'
                          : '#193B32'
                        : active
                          ? '#B99A65'
                          : '#342D27',
                      color: demoPaletteOverride
                        ? active
                          ? '#193B32'
                          : '#FFFFFF'
                        : active
                          ? '#211C18'
                          : '#FAF7F2',
                      border: demoPaletteOverride ? '2px solid #C5A568' : '2px solid #DFCFAE',
                    }}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              }
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className="relative flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition"
                  style={{
                    backgroundColor: active
                      ? demoPaletteOverride
                        ? '#E6EEE8'
                        : '#EDE2D2'
                      : 'transparent',
                    color: active
                      ? demoPaletteOverride
                        ? '#193B32'
                        : '#211C18'
                      : demoPaletteOverride
                        ? 'rgba(25, 59, 50, 0.68)'
                        : '#68574A',
                  }}
                >
                  <Icon
                    className="h-4 w-4"
                    style={
                      active && demoPaletteOverride ? { color: '#193B32' } : undefined
                    }
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                  {id === 'inicio' && newPhotosNotice && (
                    <span
                      aria-label="Nuevas publicaciones disponibles"
                      className="absolute right-3 top-1.5 h-2 w-2 rounded-full bg-[#C5A568]"
                    />
                  )}
                </button>
              );
            })}
        </div>
      </nav>
    </div>
  );
}
