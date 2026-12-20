import { AmbientSceneLayer } from '@/components/cinematic/AmbientSceneLayer';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

import { MarbleCoverflowAlbum } from './marble/MarbleCoverflowAlbum';
import { MarbleEditorialCover } from './marble/MarbleEditorialCover';
import { MarbleLivingAtmosphere } from './marble/MarbleLivingAtmosphere';
import { RevealOnScroll, type RevealVariant } from '@/components/cinematic/RevealOnScroll';
import {
  AnimatedBotanicalCorners,
  useInvitationScrollChoreography,
} from '@/features/templates/motion/SignatureMotionPrimitives';
import { resolveSignatureMotionProfile } from '@/features/templates/motion/signatureMotionSystem';
import { audioManager } from '@/lib/audioManager';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import type { InvitationConfig, SectionId } from '@/types/template.types';
import { EventCountdown } from './EventCountdown';
import { SignatureSceneLayer } from '@/features/templates/motion/SignatureSceneLayer';
import { EventCover } from './EventCover';
import { EventDressCode } from './EventDressCode';
import { EventFooter } from './EventFooter';
import { EventGallery } from './EventGallery';
import { EventGiftInfo } from './EventGiftInfo';
import { EventIntroOverlay } from './EventIntroOverlay';
import { EventLocation } from './EventLocation';
import { EventMessage } from './EventMessage';
import { EventSchedule } from './EventSchedule';
import { EventAssistantWidget, type AssistantModuleTarget } from './EventAssistantWidget';
import { IntegratedExperiencesHub } from './IntegratedExperiencesHub';
import { InvitationRsvp } from './InvitationRsvp';
import { InvitationBottomNav, type IntegratedNavSection } from './InvitationBottomNav';
import { XvGlamInvitationView } from './XvGlamInvitationView';
import { CategoryHighlightSection } from './CategoryDecorations';
import { InvitationPlayV2Section } from '@/features/play-v2/components/InvitationPlayV2Section';
import type { InvitationPlayStatus } from '@/features/play-individual/playIndividualApi';
import { shouldShowPlay } from '@/features/play-individual/playVisibility.mjs';

export interface InvitationPresentation {
  configure(config: InvitationConfig, original: InvitationConfig): InvitationConfig;
  cover(config: InvitationConfig, signedUrls: Record<string, string>): ReactNode;
  atmosphere: ReactNode;
}

interface UniversalInvitationRendererProps {
  presentation?: InvitationPresentation;
  livingAtmosphere?: ReactNode;
  config: InvitationConfig;
  signedUrls: Record<string, string>;
  viewportMode?: 'mobile' | 'desktop';
  isDraftPreview?: boolean;
  slug?: string;
  playEnabledOverride?: boolean;
  playVisibilitySource?: 'published' | 'draft' | 'demo';
  playStatus?: InvitationPlayStatus | null;
  guestToken?: string | null;
  guestContext?: GuestInvitationContext | null;
  tokenError?: string | null;
  onRsvpUpdated?: (next: GuestInvitationContext) => void;
  /** Permite forzar la reproducción de la apertura desde Preview Studio */
  forceShowIntro?: boolean;
  skipIntro?: boolean;
  openingReplay?: number;
  onIntroDismissed?: () => void;
  isLocalEvent?: boolean;
  onOpenSocial?: () => void;
  demoRsvpScope?: string;
  onStartPlay?: () => Promise<string>;
}

export function UniversalInvitationRenderer({
  config,
  presentation,
  livingAtmosphere,
  signedUrls,
  viewportMode = 'mobile',
  isDraftPreview = false,
  slug,
  playEnabledOverride,
  playVisibilitySource = 'published',
  playStatus,
  guestToken,
  guestContext,
  tokenError,
  onRsvpUpdated,
  forceShowIntro = false,
  skipIntro = false,
  openingReplay = 0,
  onIntroDismissed,
  isLocalEvent = false,
  onOpenSocial,
  demoRsvpScope,
  onStartPlay,
}: UniversalInvitationRendererProps) {
  const isXvGlam = config.templateId === 'xv_glam';
  const isMarbleSignature = config.stylePresetId === 'marble_signature';
  const motion = config.motion;
  const hasScene = Boolean(motion?.signatureScene && !presentation);
  const audio = config.audio;
  const introType = motion?.introType ?? 'none';

  const [introVisible, setIntroVisible] = useState<boolean>(() => {
    if (introType === 'none') return false;
    if (forceShowIntro) return true;
    if (skipIntro) return false;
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
  const [lockedIntroType, setLockedIntroType] = useState(introType);

  const [audioPlaying, setAudioPlaying] = useState(false);
  const [activeIntegratedSection, setActiveIntegratedSection] = useState<IntegratedNavSection>('home');
  const rendererRootRef = useRef<HTMLDivElement | null>(null);
  const motionProfile = useMemo(() => resolveSignatureMotionProfile(config), [config]);

  useInvitationScrollChoreography(
    rendererRootRef,
    motionProfile,
    motionProfile.animationsEnabled && !introVisible && !isXvGlam && !presentation && !hasScene,
  );

  const isPlayActive = shouldShowPlay({
    surface: playVisibilitySource,
    enabled: playEnabledOverride,
  });
  const isSocialActive = Boolean(config.social?.enabled);

  const handleSelectIntegratedSection = (section: IntegratedNavSection | AssistantModuleTarget) => {
    setActiveIntegratedSection(section);
    const behavior = presentation && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    if (section === 'home') {
      window.scrollTo({ top: 0, behavior });
      return;
    }
    if (section === 'rsvp' || section === 'table') {
      document.getElementById('aurevia-rsvp-section')?.scrollIntoView({ behavior });
      return;
    }
    if (section === 'games') {
      const playSection = document.getElementById('aurevia-play-invitation-section');
      if (playSection) {
        playSection.scrollIntoView({ behavior });
        return;
      }
    }
    document.getElementById('aurevia-integrated-experiences')?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    if (isXvGlam) return;
    if (introType === 'none') {
      setIntroVisible(false);
      setLockedIntroType('none');
      return;
    }
    if (forceShowIntro || openingReplay > 0) {
      setLockedIntroType(introType);
      setIntroVisible(true);
      return;
    }
    if (skipIntro) {
      setIntroVisible(false);
      setLockedIntroType(introType);
      return;
    }
    if (!introVisible) {
      setLockedIntroType(introType);
    }
  }, [isXvGlam, forceShowIntro, skipIntro, introType, openingReplay, introVisible]);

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
        playEnabledOverride={playEnabledOverride}
        playPreviewEnabled={playVisibilitySource !== 'published' && isPlayActive}
        playStatus={playStatus}
        slug={slug}
        guestToken={guestToken}
        guestContext={guestContext}
        tokenError={tokenError}
        onStartPlay={onStartPlay}
        onRsvpUpdated={onRsvpUpdated}
        isDraftPreview={isDraftPreview}
        isDemoMode={playVisibilitySource === 'demo'}
        demoRsvpScope={demoRsvpScope}
        forceShowIntro={forceShowIntro}
        skipIntro={skipIntro}
        openingReplay={openingReplay}
        onIntroDismissed={onIntroDismissed}
      />
    );
  }

  const resolvedAudioSrc = audio?.customTrackPath
    ? signedUrls[audio.customTrackPath]
    : audio?.trackId
      ? `/audio/${audio.trackId}.mp3`
      : undefined;

  const handleOpeningStart = (withSound: boolean) => {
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

  const handleEnterInvitation = (withSound: boolean) => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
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
    ['--ev-accent-ink' as string]: motionProfile.accentInkColor,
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
        content =
          presentation?.cover(config, signedUrls) ??
          (isMarbleSignature ? (
            <MarbleEditorialCover key={openingReplay} config={config} signedUrls={signedUrls} />
          ) : (
            <EventCover key={openingReplay} config={config} signedUrls={signedUrls} />
          ));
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
      case 'gallery': {
        const resolvedPhotos = config.galleryPhotos
          .map((p) => {
            const src =
              signedUrls[p.storagePath] ||
              (p.storagePath.startsWith('/') || p.storagePath.startsWith('http')
                ? p.storagePath
                : '');
            return src ? { src, caption: p.caption } : null;
          })
          .filter((item): item is { src: string; caption: string } => Boolean(item));
        if (resolvedPhotos.length === 0) return null;
        content = isMarbleSignature ? (
          <MarbleCoverflowAlbum config={config} photos={resolvedPhotos} />
        ) : (
          <EventGallery config={config} signedUrls={signedUrls} />
        );
        break;
      }
      case 'rsvp':
        content = (
          <InvitationRsvp
            demo={playVisibilitySource === 'demo'}
            preview={isDraftPreview}
            config={config}
            slug={slug}
            guestToken={guestToken}
            guestContext={guestContext}
            tokenError={tokenError}
            onRsvpUpdated={onRsvpUpdated}
            demoScope={demoRsvpScope}
          />
        );
        break;
      case 'footer':
        content = <EventFooter config={config} />;
        break;
    }

    if (presentation || hasScene) {
      return <div key={id} id={presentation && id === 'message' ? 'emma-mensaje' : undefined} data-motion-scene={id}>{content}</div>;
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

  // Compatibilidad con enlaces personalizados avanzados de invitaciones antiguas.
  const hasEnabledRsvp = config.sections.some((s) => s.id === 'rsvp' && s.enabled);
  const effectiveSections =
    playVisibilitySource !== 'demo' && config.guestRsvp?.mode !== 'simple' && (guestContext || tokenError) && !hasEnabledRsvp
      ? config.sections.map((s) => (s.id === 'rsvp' ? { ...s, enabled: true } : s))
      : config.sections;

  const sections = effectiveSections.filter((section) => section.enabled);
  const isLastScene = (section: typeof sections[number]) => section.id === 'rsvp' || section.id === 'footer';

  return (
    <div
      ref={rendererRootRef}
      style={{...themeVars, position:'relative', overflow: 'clip', isolation: 'isolate'}}
      className={
        presentation ? 'signature-motion-invitation' : hasScene
          ? 'signature-scene-host relative mx-auto min-h-full w-full max-w-[760px] pb-10'
          : viewportMode === 'mobile'
          ? 'relative mx-auto min-h-full w-full max-w-[440px] overflow-hidden pb-8'
          : 'relative mx-auto min-h-full w-full max-w-[680px] overflow-hidden pb-10'
      }
    >
      {introVisible && (
        <EventIntroOverlay
          key={openingReplay}
          config={
            lockedIntroType !== introType && config.motion
              ? { ...config, motion: { ...config.motion, introType: lockedIntroType } }
              : config
          }
          signedUrls={signedUrls}
          onOpeningStart={handleOpeningStart}
          onEnter={handleEnterInvitation}
        />
      )}

      {/* Botón flotante discreto para silenciar o reactivar la música */}
      {audio?.enabled && resolvedAudioSrc && !introVisible && (
        <button
          type="button"
          onClick={toggleMusic}
          aria-pressed={audioPlaying}
          aria-label={audioPlaying ? 'Silenciar música ambiental' : 'Activar música ambiental'}
          className={`fixed z-40 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition hover:scale-105 ${
            slug && config.navigation?.enabled !== false && (isSocialActive || isPlayActive)
              ? 'bottom-20 right-4 sm:bottom-24 sm:right-6'
              : 'bottom-5 right-5'
          }`}
          style={{
            backgroundColor: `${config.theme.primaryColor || '#202227'}E6`,
            borderColor: `${config.theme.accentColor || '#C5A572'}80`,
            color: '#FAF8F3',
          }}
        >
          {audioPlaying ? (
            <Volume2 className="h-4 w-4" style={{ color: config.theme.accentColor || '#C5A572' }} />
          ) : (
            <VolumeX className="h-4 w-4 opacity-80" />
          )}
          <span>{audioPlaying ? 'Sonando' : 'Música'}</span>
        </button>
      )}

      {!introVisible && <AmbientSceneLayer config={config} />}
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

      {/* Motor único compartido de Ambientación Visual (Marble Living / AureviaLivingBackground) */}
      {livingAtmosphere ?? presentation?.atmosphere ?? (hasScene
        ? <SignatureSceneLayer root={rendererRootRef} config={config} opening={openingReplay} />
        : isMarbleSignature
          ? <MarbleLivingAtmosphere config={config} contained={isDraftPreview} />
          : null)}

      <div className="relative z-10">
        {!presentation && !hasScene && (config.templateId === 'royal_emerald' ||
          config.identity?.ornamentStyle === 'botanical' ||
          motionProfile.ambientBotanical) && (
          <AnimatedBotanicalCorners
            enabled={motionProfile.animationsEnabled}
            color={config.theme.accentColor}
          />
        )}

        {(presentation ? sections.filter((section) => !isLastScene(section)) : sections).map((s, idx) => renderSection(s.id, idx))}
        <div data-motion-scene={(presentation || hasScene) && (isPlayActive || isSocialActive) ? 'experiences' : undefined} className={presentation ? undefined : 'contents'}>

        {/* Sección oficial Aurevia Play V2 integrada únicamente cuando está habilitada (Sección 5 y 10) */}
        {isPlayActive && (
          <InvitationPlayV2Section
            slug={slug}
            config={config}
            guestContext={guestContext}
            guestToken={guestToken}
            status={playStatus}
            onStartPlay={onStartPlay}
            heroImageUrl={config.heroPhotoPath ? signedUrls[config.heroPhotoPath] : undefined}
            previewEnabled={playVisibilitySource !== 'published' && isPlayActive}
            isDemoMode={playVisibilitySource === 'demo'}
          />
        )}

        {/* Único acceso elegante a Aurevia Social cuando está habilitado */}
        {isSocialActive && (
          <IntegratedExperiencesHub
            slug={slug}
            config={config}
            playEnabled={isPlayActive}
            socialEnabled={isSocialActive}
            isLocalEvent={isLocalEvent}
            isDraftPreview={isDraftPreview}
            isDemoMode={playVisibilitySource === 'demo'}
            heroImageUrl={config.heroPhotoPath ? signedUrls[config.heroPhotoPath] : undefined}
            guestContext={guestContext}
            activeSection={activeIntegratedSection}
            onSelectSection={handleSelectIntegratedSection}
            onOpenSocial={onOpenSocial}
          />
        )}
        </div>
        {presentation && sections.filter(isLastScene).map((section, index) => renderSection(section.id, index))}
      </div>

      {!introVisible && !isDraftPreview && (
        <>
          {playVisibilitySource !== 'demo' && (
            <EventAssistantWidget
              config={config}
              playEnabled={isPlayActive}
              socialEnabled={isSocialActive}
              hasBottomNav={Boolean(slug && config.navigation?.enabled !== false && (isSocialActive || isPlayActive))}
              onNavigateModule={(target) => handleSelectIntegratedSection(target)}
            />
          )}
          {slug && (isSocialActive || isPlayActive) && (
            <InvitationBottomNav
              activeSection={activeIntegratedSection}
              onSelectSection={handleSelectIntegratedSection}
              navigation={config.navigation}
              playEnabled={isPlayActive}
              socialEnabled={isSocialActive}
              rsvpEnabled={hasEnabledRsvp}
            />
          )}
        </>
      )}
    </div>
  );
}
