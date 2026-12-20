import { useState } from 'react';
import {
  Camera,
  Film,
  Heart,
  Home,
  Image as ImageIcon,
  MessageCircle,
  Play,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  Star,
  User,
  Zap,
} from 'lucide-react';

export type SocialPhoneScene = 'discover' | 'capture' | 'share' | 'dedicate' | 'revive';

export interface SocialPhonePhoto {
  src: string;
  label: string;
}

export interface SocialPhoneDedication {
  author: string;
  timeAgo: string;
  message: string;
  liked?: boolean;
}

export interface AureviaSocialPhoneMockupProps {
  scene: SocialPhoneScene;
  coupleTitle: string;
  eventCategoryLabel: string;
  photos: SocialPhonePhoto[];
  dedications: SocialPhoneDedication[];
  onCapturePhoto?: () => void;
  onAddDedication?: (message: string) => void;
  compact?: boolean;
}

const DEFAULT_AVATARS = ['MF', 'AT', 'LG'];

/**
 * Persistent 3D brushed-gold bezel smartphone protagonist for Aurevia Social.
 * Seamlessly morphs its live screen interface between the 5 narrative scenes:
 * Discover -> Capture -> Share -> Dedicate -> Revive.
 */
export function AureviaSocialPhoneMockup({
  scene,
  coupleTitle,
  eventCategoryLabel,
  photos,
  dedications,
  onCapturePhoto,
  onAddDedication,
  compact = false,
}: AureviaSocialPhoneMockupProps) {
  const [cameraIdx, setCameraIdx] = useState(0);
  const [flashActive, setFlashActive] = useState(false);
  const [capturedToast, setCapturedToast] = useState(false);
  const [expandedPhotoIdx, setExpandedPhotoIdx] = useState<number | null>(null);
  const [draftMsg, setDraftMsg] = useState('');

  const safePhotos = photos.length > 0 ? photos : [{ src: '/images/editorial/wedding-moment-1.jpg', label: 'Recuerdo' }];
  const heroPhoto = safePhotos[0];
  const cameraPhoto = safePhotos[cameraIdx % safePhotos.length] ?? heroPhoto;

  const triggerShutter = () => {
    setFlashActive(true);
    setCapturedToast(true);
    setCameraIdx((prev) => (prev + 1) % safePhotos.length);
    onCapturePhoto?.();
    window.setTimeout(() => setFlashActive(false), 260);
    window.setTimeout(() => setCapturedToast(false), 1800);
  };

  const handleSend = () => {
    const clean = draftMsg.trim();
    if (!clean) return;
    onAddDedication?.(clean);
    setDraftMsg('');
  };

  return (
    <div className={`as-phone-wrap ${compact ? 'as-phone-wrap--compact' : ''}`} data-phone-scene={scene}>
      {/* Floating contextual gold editorial accents matching the official artboards */}
      {scene === 'share' && (
        <div className="as-phone-badge as-phone-badge--share" aria-hidden="true">
          <Share2 className="h-5 w-5 text-[#0B2E1E]" />
        </div>
      )}
      {scene === 'dedicate' && (
        <div className="as-phone-badge as-phone-badge--envelope" aria-hidden="true">
          <Heart className="h-4 w-4 fill-[#C5A059] text-[#C5A059]" />
        </div>
      )}
      {scene === 'revive' && (
        <div className="as-phone-badge as-phone-badge--film" aria-hidden="true">
          <Film className="h-5 w-5 text-[#0B2E1E]" />
        </div>
      )}

      {/* Metallic Brushed-Gold 3D Smartphone Frame */}
      <div className="as-phone-chassis">
        <div className="as-phone-specular" aria-hidden="true" />
        <div className="as-phone-side-btn as-phone-side-btn--power" aria-hidden="true" />

        {/* Screen viewport */}
        <div className="as-phone-screen">
          {/* Dynamic notch */}
          <div className="as-phone-notch" aria-hidden="true">
            <span className="as-phone-notch-speaker" />
            <span className="as-phone-notch-cam" />
          </div>

          {/* ── SCREEN 1: DESCUBRE (Espacio privado de la celebración) ── */}
          <div
            className={`as-screen-pane ${scene === 'discover' ? 'is-active' : ''}`}
            aria-hidden={scene !== 'discover'}
          >
            <div className="as-app-header">
              <p className="as-app-brand">AUREVIA</p>
              <span className="as-app-brand-rule" />
              <p className="as-app-subbrand">SOCIAL</p>
              <p className="as-app-couple">{coupleTitle}</p>
              <p className="as-app-event">{eventCategoryLabel}</p>
              <div className="as-app-tabs">
                <span className="as-app-tab is-on">
                  <Home className="h-3 w-3" /> Inicio
                </span>
                <span className="as-app-tab">
                  <ImageIcon className="h-3 w-3" /> Galería
                </span>
                <span className="as-app-tab">
                  <Camera className="h-3 w-3" /> Cámara
                </span>
                <span className="as-app-tab">
                  <MessageCircle className="h-3 w-3" /> Mensajes
                </span>
                <span className="as-app-tab">
                  <User className="h-3 w-3" /> Perfil
                </span>
              </div>
            </div>

            <div className="as-app-body">
              <div className="as-feed-hero">
                <img src={heroPhoto.src} alt={heroPhoto.label} loading="eager" />
              </div>
              <div className="as-feed-meta">
                <div className="flex items-center gap-2">
                  <Heart className="h-3.5 w-3.5 fill-[#C23B3B] text-[#C23B3B]" />
                  <MessageCircle className="h-3.5 w-3.5 text-[#14261F]" />
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#14261F]">
                    <Heart className="h-3 w-3 fill-[#C5A059] text-[#C5A059]" /> 126
                  </span>
                </div>
                <span className="text-[10px] font-medium text-[#6C7570]">En vivo</span>
              </div>
              <div className="as-feed-strip">
                {safePhotos.slice(0, 3).map((p, idx) => (
                  <div key={`${p.src}-${idx}`} className="as-feed-thumb">
                    <img src={p.src} alt={p.label} loading="lazy" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── SCREEN 2: CAPTURA (Cámara en tiempo real) ── */}
          <div
            className={`as-screen-pane as-screen-pane--dark ${scene === 'capture' ? 'is-active' : ''}`}
            aria-hidden={scene !== 'capture'}
          >
            <div className="as-cam-top">
              <Zap className="h-3.5 w-3.5 text-[#E5C887]" />
              <span className="as-cam-ratio">4:3</span>
              <Sparkles className="h-3.5 w-3.5 text-[#FAF7F2]/80" />
            </div>

            <div className="as-cam-viewfinder">
              <img src={cameraPhoto.src} alt={cameraPhoto.label} />
              {/* Golden corner focus brackets */}
              <div className="as-cam-reticle" aria-hidden="true">
                <span className="as-corner as-corner--tl" />
                <span className="as-corner as-corner--tr" />
                <span className="as-corner as-corner--bl" />
                <span className="as-corner as-corner--br" />
              </div>
              {flashActive && <div className="as-cam-flash" aria-hidden="true" />}
              {capturedToast && (
                <div className="as-cam-toast">
                  Momento guardado en la galería
                </div>
              )}
            </div>

            <div className="as-cam-controls">
              <div className="as-cam-modes">
                <span>VIDEO</span>
                <span className="is-selected">FOTO</span>
                <span>RETRATO</span>
              </div>
              <div className="as-cam-shutter-row">
                <div className="as-cam-mini-thumb">
                  <img src={heroPhoto.src} alt="" />
                </div>
                <button
                  type="button"
                  onClick={triggerShutter}
                  className="as-cam-shutter-btn"
                  aria-label="Simular captura de fotografía"
                  title="Toca para capturar un momento de ejemplo"
                >
                  <span className="as-cam-shutter-inner" />
                </button>
                <button
                  type="button"
                  onClick={triggerShutter}
                  className="as-cam-flip-btn"
                  aria-label="Cambiar encuadre de ejemplo"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#FAF7F2]" />
                </button>
              </div>
            </div>
          </div>

          {/* ── SCREEN 3: COMPARTE (Galería privada compartida) ── */}
          <div
            className={`as-screen-pane ${scene === 'share' ? 'is-active' : ''}`}
            aria-hidden={scene !== 'share'}
          >
            <div className="as-app-header as-app-header--compact">
              <p className="as-app-brand">AUREVIA</p>
              <span className="as-app-brand-rule" />
              <p className="as-app-subbrand">SOCIAL</p>
              <div className="as-app-pills">
                <span className="as-pill is-on">
                  <ImageIcon className="h-3 w-3" /> Galería
                </span>
                <span className="as-pill">Álbumes</span>
                <span className="as-pill">
                  <Star className="h-3 w-3" /> Destacados
                </span>
              </div>
            </div>

            <div className="as-app-body as-app-body--gallery">
              <button
                type="button"
                onClick={() => setExpandedPhotoIdx(expandedPhotoIdx === 0 ? null : 0)}
                className={`as-gal-featured ${expandedPhotoIdx === 0 ? 'is-zoomed' : ''}`}
              >
                <img src={heroPhoto.src} alt={heroPhoto.label} />
                <span className="as-gal-play">
                  <Play className="h-3.5 w-3.5 fill-white text-white" />
                </span>
                <span className="as-gal-time">0:42</span>
              </button>

              <div className="as-gal-grid">
                {safePhotos.slice(0, 4).map((p, idx) => (
                  <button
                    key={`share-${p.src}-${idx}`}
                    type="button"
                    onClick={() => setExpandedPhotoIdx(expandedPhotoIdx === idx + 1 ? null : idx + 1)}
                    className={`as-gal-cell ${expandedPhotoIdx === idx + 1 ? 'is-highlighted' : ''}`}
                  >
                    <img src={p.src} alt={p.label} loading="lazy" />
                    <span className="as-gal-heart">
                      <Heart className={`h-2.5 w-2.5 ${idx % 2 === 1 ? 'fill-[#C23B3B] text-[#C23B3B]' : 'fill-white text-white'}`} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ── SCREEN 4: DEDICA (Mensajes y dedicatorias) ── */}
          <div
            className={`as-screen-pane ${scene === 'dedicate' ? 'is-active' : ''}`}
            aria-hidden={scene !== 'dedicate'}
          >
            <div className="as-app-header as-app-header--compact">
              <p className="as-app-brand">AUREVIA</p>
              <span className="as-app-brand-rule" />
              <p className="as-app-subbrand">SOCIAL</p>
              <div className="as-app-pills">
                <span className="as-pill">Galería</span>
                <span className="as-pill is-on">
                  <MessageCircle className="h-3 w-3" /> Mensajes
                </span>
                <span className="as-pill">
                  <Heart className="h-3 w-3" /> Dedicatorias
                </span>
              </div>
            </div>

            <div className="as-app-body as-app-body--messages">
              <div className="as-msg-list">
                {dedications.slice(0, 3).map((item, idx) => (
                  <article key={`${item.author}-${idx}`} className="as-msg-card">
                    <div className="as-msg-avatar">
                      {DEFAULT_AVATARS[idx % DEFAULT_AVATARS.length]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="truncate text-[10px] font-bold text-[#0B2E1E]">{item.author}</p>
                        <Heart className="h-2.5 w-2.5 shrink-0 fill-[#C5A059] text-[#C5A059]" />
                      </div>
                      <p className="text-[8.5px] text-[#7A847E]">{item.timeAgo}</p>
                      <p className="mt-0.5 line-clamp-2 text-[9.5px] leading-snug text-[#1F2421]">
                        {item.message}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              <form
                className="as-msg-input-bar"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
              >
                <input
                  type="text"
                  value={draftMsg}
                  onChange={(e) => setDraftMsg(e.target.value)}
                  placeholder="Escribe un mensaje especial..."
                  aria-label="Escribe una dedicatoria de demostración"
                  className="as-msg-input"
                />
                <button type="submit" className="as-msg-send" aria-label="Enviar dedicatoria de demostración">
                  <Send className="h-3 w-3 text-[#FAF7F2]" />
                </button>
              </form>
            </div>
          </div>

          {/* ── SCREEN 5: REVIVE (Galería final de recuerdos) ── */}
          <div
            className={`as-screen-pane ${scene === 'revive' ? 'is-active' : ''}`}
            aria-hidden={scene !== 'revive'}
          >
            <div className="as-app-header as-app-header--compact">
              <p className="as-app-brand">AUREVIA</p>
              <span className="as-app-brand-rule" />
              <p className="as-app-subbrand">SOCIAL</p>
              <p className="as-app-memories-title">Nuestros Recuerdos</p>
              <div className="as-app-pills">
                <span className="as-pill is-on">Todo</span>
                <span className="as-pill">Fotos</span>
                <span className="as-pill">Videos</span>
                <span className="as-pill">Álbumes</span>
              </div>
            </div>

            <div className="as-app-body as-app-body--gallery">
              <div className="as-gal-featured">
                <img src={safePhotos[1]?.src ?? heroPhoto.src} alt="Resumen de la celebración" />
                <span className="as-gal-play">
                  <Play className="h-3.5 w-3.5 fill-white text-white" />
                </span>
                <span className="as-gal-time">2:36</span>
              </div>

              <div className="as-gal-grid as-gal-grid--two">
                {safePhotos.slice(0, 2).map((p, idx) => (
                  <div key={`revive-${p.src}-${idx}`} className="as-gal-cell">
                    <img src={p.src} alt={p.label} loading="lazy" />
                  </div>
                ))}
              </div>

              <div className="as-memories-footer">
                <div>
                  <p className="text-[10.5px] font-semibold text-[#0B2E1E]">Mi Celebración</p>
                  <p className="text-[8.5px] text-[#6B746E]">256 fotos · 18 videos</p>
                </div>
                <span className="text-[11px] font-semibold text-[#876637]">›</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
