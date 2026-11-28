import { useMemo } from 'react';
import { ExternalLink, Palette, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import type { InvitationConfig } from '@/types/template.types';
import { createDefaultPlayV2Config, PLAY_V2_GAME_META, PLAY_V2_OFFICIAL_ORDER } from '../types';
import { resolvePlayV2Theme } from '../themeAdapter';
import { SignatureMonogramCrest } from './SignaturePrimitives';

export function PlayV2StudioPanel({
  config,
  onChange,
}: {
  config: InvitationConfig;
  onChange: (next: InvitationConfig) => void;
}) {
  const playConfig = useMemo(
    () => config.playV2 ?? createDefaultPlayV2Config(config.honorees || 'Nuestros Homenajeados', config.title || 'Nuestra Celebración'),
    [config.playV2, config.honorees, config.title],
  );

  const resolvedTheme = useMemo(
    () => resolvePlayV2Theme(config, playConfig),
    [config, playConfig],
  );

  const updatePlayConfig = (patch: Partial<typeof playConfig>) => {
    onChange({
      ...config,
      playV2: {
        ...playConfig,
        ...patch,
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Vista previa instantánea de herencia visual */}
      <div
        className="relative overflow-hidden rounded-3xl p-6"
        style={{
          background: `linear-gradient(145deg, ${resolvedTheme.stageBg}, ${resolvedTheme.stageSecondaryBg})`,
          color: resolvedTheme.stageText,
          border: `1.5px solid ${resolvedTheme.accentColor}`,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <SignatureMonogramCrest
              monogram={resolvedTheme.monogram}
              theme={resolvedTheme}
              size="sm"
              onStage={true}
            />
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.26em]"
                style={{ color: resolvedTheme.accentColor }}
              >
                Aurevia Play · Signature Experience
              </p>
              <h3
                className="mt-0.5 text-2xl font-semibold"
                style={{ fontFamily: resolvedTheme.fontEditorial }}
              >
                Herencia automática: {resolvedTheme.presetName}
              </h3>
              <p className="text-xs opacity-75">
                Colores, tipografía ({resolvedTheme.fontHeading}) y monograma sincronizados con tu plantilla activa.
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <a
              href="/demo/play"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider"
              style={{
                backgroundColor: resolvedTheme.accentColor,
                color: resolvedTheme.accentButtonTextColor,
              }}
            >
              Demo Invitado
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="/demo/play/tv"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white"
            >
              Pantalla 16:9
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Activación y reglas de desbloqueo */}
      <div className="grid gap-4 rounded-2xl border border-champagne/35 bg-ivory-soft p-5 sm:grid-cols-2">
        <label className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 text-sm font-medium">
          <span>Habilitar Aurevia Play en este evento</span>
          <input
            type="checkbox"
            checked={playConfig.enabled}
            onChange={(e) => updatePlayConfig({ enabled: e.target.checked })}
          />
        </label>

        <label className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 text-sm font-medium">
          <span>Heredar identidad de la invitación</span>
          <input
            type="checkbox"
            checked={playConfig.visualOverride?.useInvitationTheme !== false}
            onChange={(e) =>
              updatePlayConfig({
                visualOverride: {
                  ...playConfig.visualOverride,
                  useInvitationTheme: e.target.checked,
                },
              })
            }
          />
        </label>

        <Input
          label="Intervalo de desbloqueo (minutos)"
          type="number"
          min={5}
          max={180}
          value={String(playConfig.unlockIntervalMinutes)}
          onChange={(e) =>
            updatePlayConfig({
              unlockIntervalMinutes: Math.max(5, Math.min(180, Number(e.target.value) || 45)),
            })
          }
          hint="Predeterminado oficial: 45 minutos entre capítulos"
        />

        <label className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 text-sm font-medium">
          <span>¿El evento incluye Hora Loca?</span>
          <input
            type="checkbox"
            checked={playConfig.fourMoments.hasHoraLoca}
            onChange={(e) =>
              updatePlayConfig({
                fourMoments: {
                  ...playConfig.fourMoments,
                  hasHoraLoca: e.target.checked,
                },
              })
            }
          />
        </label>
      </div>

      {/* Los 4 capítulos incluidos */}
      <div className="rounded-2xl border border-champagne/30 bg-white p-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emeraldDeep">
          <Sparkles className="h-4 w-4 text-champagne" />
          <span>Secuencia Oficial de Cuatro Desafíos</span>
        </div>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {PLAY_V2_OFFICIAL_ORDER.map((gk) => (
            <div
              key={gk}
              className="rounded-xl border border-champagne/25 bg-ivory-soft px-4 py-3"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-dark">
                {PLAY_V2_GAME_META[gk].code} · +{PLAY_V2_GAME_META[gk].defaultOffsetMinutes} min
              </p>
              <p className="font-serif text-lg font-semibold text-emeraldDeep">
                {PLAY_V2_GAME_META[gk].title}
              </p>
              <p className="text-xs text-graphite-muted">{PLAY_V2_GAME_META[gk].maxSummary}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Carta del Mensaje Secreto y Premios del Podio */}
      <div className="grid gap-4 rounded-2xl border border-champagne/35 bg-ivory-soft p-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Input
            label="Frase del Mensaje Secreto (Capítulo IV)"
            value={playConfig.secretMessage.phrase}
            onChange={(e) =>
              updatePlayConfig({
                secretMessage: {
                  ...playConfig.secretMessage,
                  phrase: e.target.value,
                },
              })
            }
          />
        </div>
        <Input
          label="Firma de agradecimiento"
          value={playConfig.secretMessage.signature}
          onChange={(e) =>
            updatePlayConfig({
              secretMessage: {
                ...playConfig.secretMessage,
                signature: e.target.value,
              },
            })
          }
        />
        <div className="flex items-end">
          <p className="flex items-center gap-1.5 text-xs text-graphite-muted">
            <Palette className="h-4 w-4 text-champagne" />
            Los invitados verán la apertura de esta carta al finalizar el cuarto acto.
          </p>
        </div>

        {playConfig.prizes.map((pr, idx) => (
          <Input
            key={pr.rank}
            label={`Premio ${pr.rank}° Puesto`}
            value={pr.prizeTitle}
            onChange={(e) => {
              const nextPrizes = [...playConfig.prizes];
              nextPrizes[idx] = { ...pr, prizeTitle: e.target.value };
              updatePlayConfig({ prizes: nextPrizes });
            }}
          />
        ))}
      </div>
    </div>
  );
}
