import { useEffect, useState, type CSSProperties } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  AmbientGlow,
  CinematicLight,
  CrystalLight,
  GoldenBokeh,
  GoldenDust,
  PetalFlow,
  SilkMotion,
} from '@/components/cinematic/LightingEffects';
import { RevealOnScroll, type RevealVariant } from '@/components/cinematic/RevealOnScroll';
import { audioManager } from '@/lib/audioManager';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import type { InvitationConfig, SectionId } from '@/types/template.types';
import { EventCountdown } from './EventCountdown';
import { EventCover } from './EventCover';
import { EventDressCode } from './EventDressCode';
import { EventFooter } from './EventFooter';
import { EventGallery, type EditorialGalleryItem } from './EventGallery';
import { EventGiftInfo } from './EventGiftInfo';
import { EventIntroOverlay } from './EventIntroOverlay';
import { EventLocation } from './EventLocation';
import { EventMessage } from './EventMessage';
import { EventRSVP } from './EventRSVP';
import { EventSchedule } from './EventSchedule';
import { EventAssistantWidget, type AssistantModuleTarget } from './EventAssistantWidget';
import { IntegratedExperiencesHub } from './IntegratedExperiencesHub';
import { InvitationBottomNav, type IntegratedNavSection } from './InvitationBottomNav';
import { XvGlamInvitationView } from './XvGlamInvitationView';
import { CategoryAtmosphereBackdrop, CategoryHighlightSection } from './CategoryDecorations';
import { InvitationPlayV2Section } from '@/features/play-v2/components/InvitationPlayV2Section';
import { PhotoBoothExperience } from '@/features/photo-live/components/PhotoBoothExperience';
import type { PhotoFrameDefinition } from '@/features/photo-live/types';
import type { ComposedPhotoResult } from '@/features/photo-live/photoComposer';

interface UniversalInvitationRendererProps {
  config: InvitationConfig;
  signedUrls: Record<string, string>;
  viewportMode?: 'mobile' | 'desktop';
  isDraftPreview?: boolean;
  slug?: string;
  guestToken?: string | null;
  guestContext?: GuestInvitationContext | null;
  tokenError?: string | null;
  onRsvpUpdated?: (next: GuestInvitationContext) => void;
  /** Permite forzar la reproducción de la apertura desde Preview Studio */
  forceShowIntro?: boolean;
  onIntroDismissed?: () => void;
  /** Control de acceso Photo Live según paquete y configuración */
  photoLiveAllowed?: boolean;
  liveGalleryPhotos?: EditorialGalleryItem[];
  onExploreGallery?: () => void;
  onOpenDemoRsvp?: () => void;
  onUploadPhoto?: (
    composed: ComposedPhotoResult,
    caption: string,
    frame?: PhotoFrameDefinition,
    onProgress?: (pct: number) => void,
  ) => Promise<void>;
}

export function UniversalInvitationRenderer({
  config,
  signedUrls,
  viewportMode = 'mobile',
  isDraftPreview = false,
  slug,
  guestToken,
  guestContext,
  tokenError,
  onRsvpUpdated,
  forceShowIntro = false,
  onIntroDismissed,
  photoLiveAllowed = false,
  liveGalleryPhotos,
  onExploreGallery,
  onOpenDemoRsvp,
  onUploadPhoto,
}: UniversalInvitationRendererProps) {
  const isXvGlam = config.templateId === 'xv_glam';
  const motion = config.motion;
  const audio = config.audio;
  const introType = motion?.introType ?? 'none';

  const [introVisible, setIntroVisible] = useState<boolean>(() => {
    if (introType === 'none') return false;
    if (forceShowIntro) return true;
    if (isDraftPreview) return false;
    if (motion?.introFirstVisitOnly && slug && typeof window !== 'undefined') {
      try {
        return window.localStorage.getItem(`aurevia_intro_seen_${slug}`) !== '1';
      } catch {
        return true;
      }
    }
    return true;
  });

  const [audioPlaying, setAudioPlaying] = useState(false);
  const [activeIntegratedSection, setActiveIntegratedSection] = useState<IntegratedNavSection>('home');
  const [cameraModalOpen, setCameraModalOpen] = useState(false);

  const scrollToGallery = () => {
    const galleryEl = document.getElementById('aurevia-gallery-section');
    if (galleryEl) {
      galleryEl.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    onExploreGallery?.();
  };

  const isPlayActive = Boolean(config.playV2?.enabled && !config.playV2?.standaloneMode);

  const handleSelectIntegratedSection = (section: IntegratedNavSection | AssistantModuleTarget) => {
    setActiveIntegratedSection(section);
    if (section === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (section === 'rsvp' || section === 'table') {
      document.getElementById('aurevia-rsvp-section')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (section === 'games') {
      const playSection = document.getElementById('aurevia-play-invitation-section');
      if (playSection) {
        playSection.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    document.getElementById('aurevia-integrated-experiences')?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isXvGlam) return;
    if (forceShowIntro && introType !== 'none') {
      setIntroVisible(true);
    }
  }, [isXvGlam, forceShowIntro, introType]);

  // Suscribirse al AudioManager centralizado y limpiar al salir del evento
  useEffect(() => {
    if (isXvGlam) return;
    const unsub = audioManager.subscribe((st) => setAudioPlaying(st.isPlaying));
    return () => {
      unsub();
      audioManager.stopImmediate();
    };
  }, [isXvGlam, slug]);

  if (isXvGlam) {
    return (
      <XvGlamInvitationView
        config={config}
        signedUrls={signedUrls}
        slug={slug}
        guestToken={guestToken}
        guestContext={guestContext}
        tokenError={tokenError}
        onRsvpUpdated={onRsvpUpdated}
        isDraftPreview={isDraftPreview}
        forceShowIntro={forceShowIntro}
        onIntroDismissed={onIntroDismissed}
      />
    );
  }

  const resolvedAudioSrc = audio?.customTrackPath
    ? signedUrls[audio.customTrackPath]
    : audio?.trackId
      ? `/audio/${audio.trackId}.mp3`
      : undefined;

  const handleEnterInvitation = (withSound: boolean) => {
    setIntroVisible(false);
    onIntroDismissed?.();
    if (slug && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(`aurevia_intro_seen_${slug}`, '1');
      } catch {
        // ignore
      }
    }
    if (withSound && audio?.enabled && resolvedAudioSrc) {
      void audioManager.play(resolvedAudioSrc, {
        volume: audio.volume,
        loop: audio.loop,
        fadeIn: audio.fadeIn,
      });
    } else if (!withSound) {
      audioManager.markMutedByGuest();
    }
  };

  const toggleMusic = () => {
    if (!resolvedAudioSrc) return;
    if (audioPlaying) {
      audioManager.pause(audio?.fadeOut ?? true);
    } else {
      void audioManager.play(resolvedAudioSrc, {
        volume: audio?.volume ?? 0.35,
        loop: audio?.loop ?? true,
        fadeIn: audio?.fadeIn ?? true,
      });
    }
  };

  const themeVars: CSSProperties = {
    ['--ev-primary' as string]: config.theme.primaryColor,
    ['--ev-secondary' as string]: config.theme.secondaryColor,
    ['--ev-accent' as string]: config.theme.accentColor,
    ['--ev-bg' as string]: config.theme.backgroundColor,
    ['--ev-surface' as string]: config.theme.surfaceColor,
    ['--ev-text' as string]: config.theme.textColor,
    ['--ev-font-heading' as string]: `"${config.theme.fontHeading}", Georgia, serif`,
    ['--ev-font-body' as string]: `"${config.theme.fontBody}", system-ui, sans-serif`,
    backgroundColor: config.theme.backgroundColor,
    color: config.theme.textColor,
    fontFamily: `"${config.theme.fontBody}", system-ui, sans-serif`,
  };

  const revealVariant: RevealVariant =
    motion?.sectionTransition === 'slide'
      ? 'slide-left'
      : motion?.sectionTransition === 'scale'
        ? 'scale-subtle'
        : motion?.sectionTransition === 'none'
          ? 'fade-in'
          : 'fade-up';

  function renderSection(id: SectionId, index: number) {
    let content = null;
    switch (id) {
      case 'cover':
        content = (
          <EventCover
            config={config}
            signedUrls={signedUrls}
            canUsePhotoLive={photoLiveAllowed && config.photoLive?.enabled !== false}
            onOpenCamera={() => setCameraModalOpen(true)}
            onOpenGallery={scrollToGallery}
          />
        );
        break;
      case 'countdown':
        content = <EventCountdown config={config} />;
        break;
      case 'message':
        content = (
          <>
            <EventMessage config={config} />
            <CategoryHighlightSection config={config} />
          </>
        );
        break;
      case 'location':
        content = <EventLocation config={config} />;
        break;
      case 'schedule':
        content = <EventSchedule config={config} />;
        break;
      case 'dress_code':
        content = <EventDressCode config={config} />;
        break;
      case 'gift_info':
        content = <EventGiftInfo config={config} />;
        break;
      case 'gallery':
        content = (
          <EventGallery
            config={config}
            signedUrls={signedUrls}
            slug={slug}
            guestToken={guestToken}
            livePhotos={liveGalleryPhotos}
            allowDownloads={config.photoLive?.allowDownloads ?? true}
            canUsePhotoLive={photoLiveAllowed && config.photoLive?.enabled !== false}
            onOpenCamera={() => setCameraModalOpen(true)}
            onExploreAll={onExploreGallery}
          />
        );
        break;
      case 'rsvp':
        content = (
          <EventRSVP
            config={config}
            slug={slug}
            guestToken={guestToken}
            guestContext={guestContext}
            tokenError={tokenError}
            onRsvpUpdated={onRsvpUpdated}
            onOpenDemoRsvp={onOpenDemoRsvp}
          />
        );
        break;
      case 'footer':
        content = <EventFooter config={config} />;
        break;
    }

    if (id === 'cover' || motion?.sectionTransition === 'none') {
      return <div key={id}>{content}</div>;
    }

    return (
      <RevealOnScroll key={id} variant={revealVariant} delayMs={Math.min(index * 40, 160)}>
        {content}
      </RevealOnScroll>
    );
  }

  // Si llega un enlace personalizado con token (?t=...) o modo acreditación/demo RSVP y la sección 'rsvp' estaba desactivada en borrador antiguo, asegurar renderizado de RSVP
  const hasEnabledRsvp = config.sections.some((s) => s.id === 'rsvp' && s.enabled);
  const effectiveSections =
    (guestContext || tokenError || onOpenDemoRsvp) && !hasEnabledRsvp
      ? config.sections.map((s) => (s.id === 'rsvp' ? { ...s, enabled: true } : s))
      : config.sections;

  const densityCount =
    motion?.particlesDensity === 'high' ? 24 : motion?.particlesDensity === 'medium' ? 14 : 8;

  return (
    <div
      style={themeVars}
      className={
        viewportMode === 'mobile'
          ? 'relative mx-auto min-h-full w-full max-w-[440px] overflow-hidden pb-8'
          : 'relative mx-auto min-h-full w-full max-w-[680px] overflow-hidden pb-10'
      }
    >
      {introVisible && (
        <EventIntroOverlay
          config={config}
          signedUrls={signedUrls}
          onEnter={handleEnterInvitation}
        />
      )}

      {/* Botón flotante accesible de música si el evento tiene audio habilitado */}
      {audio?.enabled && resolvedAudioSrc && !introVisible && (
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={audioPlaying ? 'Pausar música' : 'Reproducir música'}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-1.5 rounded-full border border-[#B99A61]/50 bg-[#193B32]/90 px-3.5 py-2 text-xs font-semibold text-[#FAF8F3] shadow-lg backdrop-blur-md transition hover:scale-105"
        >
          {audioPlaying ? <Volume2 className="h-4 w-4 text-[#B99A61]" /> : <VolumeX className="h-4 w-4" />}
          <span>{audioPlaying ? 'Sonando' : 'Música'}</span>
        </button>
      )}

      {isDraftPreview && (
        <div
          className="sticky top-0 z-20 border-b px-3 py-1.5 text-center text-[10px] font-bold uppercase tracking-widest"
          style={{
            backgroundColor: config.theme.accentColor,
            color: '#14261F',
            borderColor: 'rgba(0,0,0,0.12)',
          }}
        >
          Vista Previa del Borrador · No visible al público hasta publicar
        </div>
      )}

      {/* Capas audiovisuales configuradas en Motion Studio */}
      {motion?.lightingEffect === 'ambient_glow' && (
        <AmbientGlow color={`${motion.lightingColor || config.theme.accentColor}28`} position="top" />
      )}
      {motion?.lightingEffect === 'cinematic_light' && (
        <CinematicLight intensity={motion.lightingIntensity} />
      )}
      {motion?.lightingEffect === 'silk_motion' && <SilkMotion tone="ivory" />}
      {motion?.lightingEffect === 'crystal_light' && <CrystalLight />}

      {motion?.particlesEnabled && motion.particlesType === 'golden_dust' && (
        <GoldenDust density={densityCount} />
      )}
      {motion?.particlesEnabled && motion.particlesType === 'petals' && (
        <PetalFlow count={densityCount} />
      )}
      {motion?.particlesEnabled && motion.particlesType === 'bokeh' && (
        <GoldenBokeh count={Math.max(3, Math.floor(densityCount / 3))} tone="champagne" />
      )}

      <div className="relative z-10">
        <CategoryAtmosphereBackdrop config={config} />
        {(config.templateId === 'royal_emerald' || config.identity?.ornamentStyle === 'botanical') && (
          <div
            className="pointer-events-none flex justify-between px-4 pt-3 opacity-50"
            aria-hidden="true"
            style={{ color: config.theme.accentColor }}
          >
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <path
                d="M4 24C4 14 10 6 22 4C18 14 12 20 4 24Z"
                stroke="currentColor"
                strokeWidth="1.3"
              />
            </svg>
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <path
                d="M24 24C24 14 18 6 6 4C10 14 16 20 24 24Z"
                stroke="currentColor"
                strokeWidth="1.3"
              />
            </svg>
          </div>
        )}

        {effectiveSections.filter((s) => s.enabled).map((s, idx) => renderSection(s.id, idx))}

        {/* Sección oficial Aurevia Play V2 integrada únicamente cuando está habilitada (Sección 5 y 10) */}
        {isPlayActive && (
          <InvitationPlayV2Section
            slug={slug}
            config={config}
            guestContext={guestContext}
            isDraftPreview={isDraftPreview}
          />
        )}

        {slug && !isDraftPreview && (
          <IntegratedExperiencesHub
            slug={slug}
            config={config}
            playEnabled={isPlayActive}
            guestContext={guestContext}
            activeSection={activeIntegratedSection}
            onSelectSection={handleSelectIntegratedSection}
          />
        )}
      </div>

      {!introVisible && !isDraftPreview && (
        <>
          <EventAssistantWidget
            config={config}
            playEnabled={isPlayActive}
            hasBottomNav={Boolean(slug && config.navigation?.enabled !== false)}
            onNavigateModule={(target) => handleSelectIntegratedSection(target)}
          />
          {slug && (
            <InvitationBottomNav
              activeSection={activeIntegratedSection}
              onSelectSection={handleSelectIntegratedSection}
              navigation={config.navigation}
              playEnabled={isPlayActive}
            />
          )}
        </>
      )}

      {cameraModalOpen && photoLiveAllowed && (
        <PhotoBoothExperience
          slug={slug || 'demo'}
          eventType={config.eventType}
          honorees={config.honorees}
          monogram={config.monogram}
          theme={{
            primaryColor: config.theme.primaryColor,
            accentColor: config.theme.accentColor,
          }}
          customFrames={config.photoLive?.frames as PhotoFrameDefinition[] | undefined}
          signedFrameUrls={signedUrls}
          allowDownloads={config.photoLive?.allowDownloads ?? true}
          maxResolutionPx={config.photoLive?.maxResolutionPx ?? 1920}
          allowFileFallback={config.photoLive?.allowFileFallback ?? true}
          moderationRequired={!onUploadPhoto}
          mode="modal"
          onClose={() => setCameraModalOpen(false)}
          onOpenGallery={() => {
            setCameraModalOpen(false);
            scrollToGallery();
          }}
          onUploadReadyPhoto={
            onUploadPhoto ??
            (async () => {
              // Fallback seguro cuando no hay handler externo
            })
          }
        />
      )}
    </div>
  );
}
