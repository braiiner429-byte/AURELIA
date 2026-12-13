import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Clock, Download, Lock, RotateCcw, Share2, Sparkles } from 'lucide-react';
import { PhotoBoothExperience } from '@/features/photo-live/components/PhotoBoothExperience';
import { generateFourMomentsCollage, type CollageFormat } from '../collageGenerator';
import { playV2Sound } from '../soundEffects';
import type { PlayV2ResolvedTheme } from '../themeAdapter';
import type { PlayV2Config, PlayV2EngineState, PlayV2MissionKey, PlayV2Participant } from '../types';
import { SignatureAmbientField } from './SignaturePrimitives';

/* ─────────────────────────────────────────────────────────────────────────────
 * JUEGO 03 — CUATRO MOMENTOS (COLECCIÓN EDITORIAL FOTOGRÁFICA + COLLAGE)
 * ───────────────────────────────────────────────────────────────────────────── */
export function PlayV2FourMomentsGame({
  slug,
  config,
  state,
  participant,
  theme,
  onUploadMissionPhoto,
  demoSamplePhotos,
  sampleOnly = false,
  commercialQuickDemo = false,
}: {
  slug: string;
  config: PlayV2Config;
  state: PlayV2EngineState;
  participant: PlayV2Participant;
  theme: PlayV2ResolvedTheme;
  onUploadMissionPhoto: (
    missionKey: PlayV2MissionKey,
    dataUrl: string,
    frameName: string,
    autoApproveDemo?: boolean,
  ) => void;
  demoSamplePhotos?: Record<PlayV2MissionKey, string>;
  sampleOnly?: boolean;
  commercialQuickDemo?: boolean;
}) {
  const [activeMission, setActiveMission] = useState<PlayV2MissionKey | null>(null);
  const [collagePreviewUrl, setCollagePreviewUrl] = useState<string | null>(null);
  const [collagePreviewFormat, setCollagePreviewFormat] = useState<CollageFormat>('square_1080');
  const [collageStatus, setCollageStatus] = useState<string | null>(null);
  const autoBuiltCollageRef = useRef(false);

  const missions = config.fourMoments.missions;
  const romans = ['I', 'II', 'III', 'IV'];

  const approvedList = missions
    .map((m) => ({
      mission: m,
      submission: participant.moments[m.key],
    }))
    .filter((entry) => entry.submission?.validationStatus === 'approved');

  const capturedCount = missions.filter((m) => Boolean(participant.moments[m.key])).length;
  const allFourApproved = approvedList.length >= 4;

  const handleBuildCollage = async (format: CollageFormat, triggerDownload: boolean) => {
    if (!allFourApproved) return;
    setCollagePreviewFormat(format);
    setCollageStatus('Componiendo recuerdo editorial…');
    try {
      const dataUrl = await generateFourMomentsCollage({
        format,
        theme,
        eventDateLabel: state.eventDateLabel,
        participantLabel: `${participant.displayName} · ${participant.tableName ?? 'Invitado de Honor'}`,
        photos: approvedList.map((entry) => ({
          title: entry.mission.title,
          dataUrl: entry.submission!.previewDataUrl,
        })),
      });
      setCollagePreviewUrl(dataUrl);
      if (triggerDownload) {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `aurevia-cuatro-momentos-${format === 'square_1080' ? '1080x1080' : '1080x1920'}.jpg`;
        link.click();
        setCollageStatus('Recuerdo guardado en alta resolución.');
      } else {
        setCollageStatus(null);
      }
    } catch (err) {
      setCollageStatus(err instanceof Error ? err.message : 'No fue posible componer el collage.');
    }
  };

  useEffect(() => {
    if (!allFourApproved) {
      autoBuiltCollageRef.current = false;
      setCollagePreviewUrl(null);
      return;
    }
    if ((commercialQuickDemo || sampleOnly) && !autoBuiltCollageRef.current) {
      autoBuiltCollageRef.current = true;
      void handleBuildCollage('square_1080', false);
    }
  }, [allFourApproved, commercialQuickDemo, sampleOnly]);

  const handleNativeShare = async () => {
    if (!collagePreviewUrl || typeof navigator.share === 'undefined') return;
    try {
      const res = await fetch(collagePreviewUrl);
      const blob = await res.blob();
      const file = new File([blob], 'aurevia-cuatro-momentos.jpg', { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${state.eventTitle} · Cuatro Momentos`,
          files: [file],
        });
      }
    } catch {
      // Cancelado por el usuario
    }
  };

  return (
    <div className="play-reveal space-y-5">
      {/* Banner especial cuando se activa la Hora Loca (sin estrobos) */}
      {state.horaLocaActive && (
        <div
          className="relative overflow-hidden rounded-3xl p-5"
          style={{
            background: `linear-gradient(135deg, ${theme.stageBg}, ${theme.primaryColor})`,
            color: theme.stageText,
            border: `1px solid ${theme.accentColor}`,
            boxShadow: `0 16px 40px ${theme.ambientGlowColor}`,
          }}
        >
          <SignatureAmbientField accentColor={theme.accentColor} />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.24em]"
                style={{ color: theme.accentColor }}
              >
                Momento Especial Activado
              </p>
              <h4
                className="mt-1 text-2xl font-semibold"
                style={{ fontFamily: theme.fontEditorial }}
              >
                ¡La Hora Loca está abierta!
              </h4>
              <p className="mt-0.5 text-xs opacity-80">
                La cuarta fotografía ya está disponible para completar tu collage oficial.
              </p>
            </div>
            {!participant.moments.hora_loca && (
              <button
                type="button"
                onClick={() => setActiveMission('hora_loca')}
                className="rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] transition hover:opacity-95"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentButtonTextColor,
                }}
              >
                Capturar ahora
              </button>
            )}
          </div>
        </div>
      )}

      {/* Folio fotográfico principal */}
      <div
        className="rounded-[28px] p-5 sm:p-7"
        style={{
          backgroundColor: theme.elevatedSurfaceColor,
          border: `1px solid ${theme.hairlineBorder}`,
          boxShadow: theme.cardShadow,
          color: theme.textColor,
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.24em]"
              style={{ color: theme.accentColor }}
            >
              Colección Fotográfica Oficial
            </p>
            <h3
              className="mt-1 text-2xl font-semibold sm:text-3xl"
              style={{ fontFamily: theme.fontEditorial }}
            >
              Cuatro retratos de una noche irrepetible
            </h3>
          </div>

          <div
            className="play-tabular rounded-2xl px-3.5 py-2 text-right"
            style={{
              backgroundColor: `${theme.accentColor}14`,
              border: `1px solid ${theme.hairlineBorder}`,
            }}
          >
            <div className="text-sm font-bold" style={{ color: theme.accentColor }}>
              {approvedList.length} / 4 validadas
            </div>
            <div className="text-[10px] opacity-70">{capturedCount} capturadas · máx. 1.500 pts</div>
          </div>
        </div>

        {/* Barra de progreso de colección */}
        <div className="mt-4 grid grid-cols-4 gap-2">
          {missions.map((m) => {
            const sub = participant.moments[m.key];
            const isValid = sub?.validationStatus === 'approved';
            const isPending = sub?.validationStatus === 'pending';
            return (
              <div
                key={m.key}
                className="h-1.5 rounded-full transition-all duration-500"
                style={{
                  backgroundColor: isValid
                    ? theme.accentColor
                    : isPending
                      ? `${theme.accentColor}66`
                      : theme.isDarkSurface
                        ? 'rgba(255,255,255,0.1)'
                        : 'rgba(16,20,18,0.08)',
                }}
              />
            );
          })}
        </div>

        {demoSamplePhotos && !allFourApproved && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs" style={{ backgroundColor: `${theme.accentColor}12`, border: `1px solid ${theme.hairlineBorder}` }}>
            <span>
              {sampleOnly || commercialQuickDemo
                ? 'Toca cada espacio para añadir una foto de ejemplo o completa los cuatro al instante.'
                : 'Prueba con tu cámara o completa las misiones con fotografías de ejemplo.'}
            </span>
            <button
              type="button"
              onClick={() => {
                const pending = missions.filter((m) => !participant.moments[m.key]);
                pending.forEach((m, idx) => {
                  const delay = commercialQuickDemo ? idx * 110 : 0;
                  window.setTimeout(() => {
                    const sample = demoSamplePhotos[m.key] ?? '/images/editorial/hero-celebration.jpg';
                    onUploadMissionPhoto(m.key, sample, 'Marco Aurevia Demo', true);
                  }, delay);
                });
                playV2Sound.playCue('correct', config.soundEffectsEnabled);
              }}
              className="min-h-[38px] rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.15em] transition hover:opacity-90"
              style={{
                backgroundColor: theme.accentColor,
                color: theme.accentButtonTextColor,
              }}
            >
              Completar los 4 momentos
            </button>
          </div>
        )}

        {/* Hojas de contacto 2x2 que anticipan el collage */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {missions.map((mission, mIdx) => {
            const lockedByHoraLoca = mission.lockedUntilHoraLoca && !state.horaLocaActive;
            const submission = participant.moments[mission.key];
            const status = submission?.validationStatus;
            const titleLabel =
              mission.key === 'hora_loca' && !config.fourMoments.hasHoraLoca
                ? config.fourMoments.equivalentTitle
                : mission.title;

            return (
              <div
                key={mission.key}
                className="group relative flex flex-col overflow-hidden rounded-2xl transition-all"
                style={{
                  backgroundColor: lockedByHoraLoca ? theme.stageBg : theme.backgroundColor,
                  color: lockedByHoraLoca ? theme.stageText : theme.textColor,
                  border:
                    status === 'approved'
                      ? `1.5px solid ${theme.accentColor}`
                      : `1px solid ${lockedByHoraLoca ? theme.stageBorder : theme.hairlineBorder}`,
                }}
              >
                {/* Marco de imagen o espacio editorial reservado */}
                <div
                  onClick={
                    demoSamplePhotos && !lockedByHoraLoca && !submission
                      ? () => {
                          const sample =
                            demoSamplePhotos[mission.key] ?? '/images/editorial/hero-celebration.jpg';
                          onUploadMissionPhoto(mission.key, sample, 'Marco Aurevia Demo', true);
                          playV2Sound.playCue('correct', config.soundEffectsEnabled);
                        }
                      : undefined
                  }
                  className={`relative aspect-[4/3] w-full overflow-hidden ${
                    demoSamplePhotos && !lockedByHoraLoca && !submission ? 'cursor-pointer' : ''
                  }`}
                >
                  {submission?.previewDataUrl ? (
                    <>
                      <img
                        src={submission.previewDataUrl}
                        alt={titleLabel}
                        className="play-reveal-fast h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(10,12,14,0.28) 0%, transparent 40%, rgba(10,12,14,0.72) 100%)',
                        }}
                      />
                    </>
                  ) : (
                    <div
                      className="flex h-full w-full flex-col items-center justify-center p-6 text-center"
                      style={{
                        background: lockedByHoraLoca
                          ? `radial-gradient(circle at center, ${theme.stageSpotlight}, transparent 75%)`
                          : `radial-gradient(circle at center, ${theme.ambientGlowColor}, transparent 75%)`,
                      }}
                    >
                      {lockedByHoraLoca ? (
                        <Lock className="h-7 w-7 opacity-75" style={{ color: theme.accentColor }} />
                      ) : (
                        <Camera className="h-7 w-7 opacity-65" style={{ color: theme.accentColor }} />
                      )}
                      <span
                        className="mt-2 text-[10px] font-semibold uppercase tracking-[0.22em] opacity-70"
                      >
                        {lockedByHoraLoca ? 'Reservada para Hora Loca' : 'Espacio reservado'}
                      </span>
                    </div>
                  )}

                  {/* Sello de capítulo y estado */}
                  <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-[0.18em]"
                      style={{
                        backgroundColor: 'rgba(12,15,14,0.68)',
                        color: theme.accentColor,
                        border: `1px solid ${theme.accentColor}55`,
                        fontFamily: `"${theme.fontHeading}", Georgia, serif`,
                      }}
                    >
                      {romans[mIdx]}
                    </span>

                    {status === 'approved' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        <CheckCircle2 className="h-3 w-3" />
                        Válida · +250
                      </span>
                    )}
                    {status === 'pending' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-stone-950">
                        <Clock className="h-3 w-3" />
                        En revisión
                      </span>
                    )}
                    {status === 'rejected' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        <RotateCcw className="h-3 w-3" />
                        Reintentar
                      </span>
                    )}
                  </div>
                </div>

                {/* Pie de tarjeta editorial */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h4
                      className="text-lg font-semibold leading-snug"
                      style={{ fontFamily: theme.fontEditorial }}
                    >
                      {titleLabel}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed opacity-75">
                      {lockedByHoraLoca
                        ? 'Se revelará cuando comience la Hora Loca de la celebración.'
                        : mission.description}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2">
                    {!sampleOnly && <button
                      type="button"
                      disabled={lockedByHoraLoca}
                      onClick={() => setActiveMission(mission.key)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] transition-all active:scale-[0.99] disabled:opacity-40"
                      style={{
                        backgroundColor: lockedByHoraLoca
                          ? 'rgba(255,255,255,0.06)'
                          : submission
                            ? 'transparent'
                            : theme.primaryColor,
                        color: lockedByHoraLoca
                          ? theme.stageMutedText
                          : submission
                            ? theme.textColor
                            : theme.primaryButtonTextColor,
                        border: submission ? `1px solid ${theme.strongBorder}` : 'none',
                      }}
                    >
                      {lockedByHoraLoca ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          Bloqueada hasta Hora Loca
                        </>
                      ) : submission ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          {status === 'rejected' ? 'Repetir fotografía' : 'Cambiar fotografía'}
                        </>
                      ) : (
                        <>
                          <Camera className="h-3.5 w-3.5" />
                          Capturar recuerdo
                        </>
                      )}
                    </button>}

                    {demoSamplePhotos && !lockedByHoraLoca && !submission && (
                      <button
                        type="button"
                        onClick={() => {
                          const sample =
                            demoSamplePhotos[mission.key] ?? '/images/editorial/hero-celebration.jpg';
                          onUploadMissionPhoto(mission.key, sample, 'Marco Aurevia Demo', true);
                          playV2Sound.playCue('correct', config.soundEffectsEnabled);
                        }}
                        className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition hover:opacity-90"
                        style={{
                          border: `1px solid ${theme.accentColor}66`,
                          color: theme.accentColor,
                        }}
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>Usar fotografía de ejemplo</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sección de Collage Editorial Desbloqueado */}
        {allFourApproved && (
          <div
            className="play-reveal mt-6 rounded-3xl p-5 sm:p-6"
            style={{
              background: `linear-gradient(145deg, ${theme.stageBg}, ${theme.stageSecondaryBg})`,
              color: theme.stageText,
              border: `1.5px solid ${theme.accentColor}`,
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.24em]"
                  style={{ color: theme.accentColor }}
                >
                  Colección Completa · +1.500 pts obtenidos
                </p>
                <h4
                  className="mt-1 text-2xl font-semibold"
                  style={{ fontFamily: theme.fontEditorial }}
                >
                  Tu Collage Oficial está listo para compartir
                </h4>
              </div>
              <button
                type="button"
                onClick={() => handleBuildCollage(collagePreviewFormat, false)}
                className="rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em]"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  color: theme.accentColor,
                  border: `1px solid ${theme.accentColor}55`,
                }}
              >
                Previsualizar
              </button>
            </div>

            {collagePreviewUrl && (
              <div className="mt-4 flex justify-center">
                <img
                  src={collagePreviewUrl}
                  alt="Vista previa del collage Cuatro Momentos"
                  className="max-h-96 rounded-2xl border object-contain shadow-2xl"
                  style={{ borderColor: `${theme.accentColor}66` }}
                />
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => handleBuildCollage('square_1080', true)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold uppercase tracking-[0.15em]"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentButtonTextColor,
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Post 1080 × 1080
              </button>
              <button
                type="button"
                onClick={() => handleBuildCollage('story_1080_1920', true)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold uppercase tracking-[0.15em]"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  color: theme.stageText,
                  border: `1px solid ${theme.accentColor}70`,
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Story 1080 × 1920
              </button>
              {collagePreviewUrl && typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold uppercase tracking-[0.15em]"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    color: theme.accentColor,
                  }}
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Compartir
                </button>
              )}
            </div>

            {collageStatus && (
              <p className="mt-2.5 text-xs opacity-80" style={{ color: theme.accentColor }}>
                {collageStatus}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Modal reutilizando PhotoBoothExperience de Photo Live */}
      {activeMission && (
        <PhotoBoothExperience
          mode="modal"
          slug={slug}
          eventType="quinceanera"
          honorees={theme.honorees}
          monogram={theme.monogram}
          subtitleDate={state.eventDateLabel}
          theme={{ primaryColor: theme.primaryColor, accentColor: theme.accentColor }}
          allowFileFallback={true}
          onClose={() => setActiveMission(null)}
          onUploadReadyPhoto={async (composed, _caption, frame) => {
            const dataUrl = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.onerror = () => reject(new Error('Error leyendo captura'));
              reader.readAsDataURL(composed.finalFile);
            });
            onUploadMissionPhoto(
              activeMission,
              dataUrl,
              frame?.name ?? 'Marco Aurevia',
              state.demoAutoApprovePhotos ?? true,
            );
            playV2Sound.playCue('correct', config.soundEffectsEnabled);
            setActiveMission(null);
          }}
        />
      )}
    </div>
  );
}
