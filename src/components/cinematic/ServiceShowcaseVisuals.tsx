import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Disc3,
  Heart,
  MailOpen,
  MonitorPlay,
  QrCode,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { useMotionPreferences, useViewportVisibility } from './MotionContext';

export type ShowcaseVisualKey =
  | 'invite'
  | 'guest'
  | 'memories'
  | 'play'
  | 'dj'
  | 'live'
  | 'album';

/**
 * Representaciones visuales animadas (ligeras y pausadas fuera de pantalla)
 * para mostrar cómo funciona cada servicio en una celebración real.
 */
export function ServiceShowcaseVisual({ kind }: { kind: ShowcaseVisualKey }) {
  const { reducedMotion } = useMotionPreferences();
  const { ref, isVisible } = useViewportVisibility<HTMLDivElement>({
    once: false,
    threshold: 0.2,
  });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reducedMotion || !isVisible) return;
    const id = window.setInterval(() => setTick((t) => (t + 1) % 4), 2400);
    return () => window.clearInterval(id);
  }, [reducedMotion, isVisible]);

  const activeStep = reducedMotion ? 1 : tick;

  return (
    <div
      ref={ref}
      className="relative overflow-hidden rounded-[1.75rem] border border-[#EDE5D8] bg-[#FAF8F3] p-5 shadow-luxury"
    >
      {kind === 'invite' && (
        <div className="mx-auto max-w-[240px] rounded-[2rem] border-4 border-[#193B32] bg-[#FDFCF9] p-3.5 shadow-lg">
          <div className="mx-auto mb-2.5 h-1.5 w-12 rounded-full bg-[#EDE5D8]" />
          <div className="relative overflow-hidden rounded-2xl border border-[#EDE5D8] bg-[#FAF8F3] p-3 text-center">
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-[#193B32] text-[#B99A61] transition-transform duration-700">
              <MailOpen
                className={`h-4 w-4 transition-transform duration-500 ${
                  activeStep % 2 === 1 ? 'scale-110' : 'scale-100'
                }`}
              />
            </div>
            <p className="mt-2 text-[9px] font-bold uppercase tracking-[0.2em] text-[#826735]">
              {activeStep === 0 ? 'Abriendo invitación' : 'Valeria & Alejandro'}
            </p>
            <div className="mt-2 h-20 overflow-hidden rounded-xl">
              <img
                src="/images/editorial/demo-wedding-cover.jpg"
                alt="Invitación digital en celular"
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-1000"
                style={{
                  transform: activeStep >= 1 ? 'scale(1.04)' : 'scale(1)',
                }}
              />
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-[#193B32] px-2 py-1.5 text-[#FAF8F3]">
              <div>
                <p className="font-serif text-sm font-bold leading-none">
                  {32 - (activeStep % 2)}
                </p>
                <p className="text-[8px] uppercase opacity-75">Días</p>
              </div>
              <div>
                <p className="font-serif text-sm font-bold leading-none">14</p>
                <p className="text-[8px] uppercase opacity-75">Hrs</p>
              </div>
              <div>
                <p className="font-serif text-sm font-bold leading-none">
                  {45 - activeStep}
                </p>
                <p className="text-[8px] uppercase opacity-75">Min</p>
              </div>
            </div>
            <div className="mt-2.5 rounded-full bg-[#B99A61] py-1.5 text-[10px] font-bold text-[#193B32] transition-all">
              {activeStep >= 2 ? '✓ Asistencia confirmada' : 'Confirmar asistencia'}
            </div>
          </div>
        </div>
      )}

      {kind === 'guest' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-2xl border border-[#EDE5D8] bg-white px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Users className="h-4 w-4 text-[#193B32]" />
              <div>
                <p className="text-xs font-bold text-[#193B32]">Familia Mendoza</p>
                <p className="text-[10px] text-[#585E58]">3 cupos autorizados</p>
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors duration-500 ${
                activeStep >= 1
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-[#EDE5D8] text-[#826735]'
              }`}
            >
              {activeStep >= 1 ? 'Confirmada (3/3)' : 'Respondiendo...'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {['Camila', 'Andrés', 'Sofía'].map((name, idx) => {
              const confirmed = activeStep >= idx;
              return (
                <div
                  key={name}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-[11px] transition-all duration-500 ${
                    confirmed
                      ? 'border-[#193B32]/30 bg-white text-[#193B32]'
                      : 'border-[#EDE5D8] bg-[#FAF8F3] text-[#585E58]'
                  }`}
                >
                  <span className="font-medium">{name}</span>
                  <Check
                    className={`h-3.5 w-3.5 transition-opacity ${
                      confirmed ? 'opacity-100 text-emerald-700' : 'opacity-20'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-[#193B32] px-4 py-3 text-[#FAF8F3]">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#B99A61]">
                Mesa asignada automáticamente
              </p>
              <p className="font-serif text-lg font-semibold">
                Mesa #3 · Jardín de Olivos
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF8F3] p-2 text-[#193B32]">
              <QrCode className="h-6 w-6" />
            </div>
          </div>
        </div>
      )}

      {kind === 'memories' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#193B32]">
              <Camera className="h-3.5 w-3.5 text-[#826735]" />
              Galería en vivo desde los celulares
            </span>
            <span className="rounded-full bg-[#EDE5D8] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#193B32]">
              +{12 + activeStep * 3} fotos
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              '/images/steps/step-1-cuentanos.jpg',
              '/images/steps/step-3-comparte.jpg',
              '/images/steps/step-4-disfruta.jpg',
            ].map((src, idx) => (
              <div
                key={src}
                className={`overflow-hidden rounded-xl border border-[#EDE5D8] bg-white transition-all duration-700 ${
                  activeStep >= idx ? 'opacity-100 translate-y-0' : 'opacity-50 translate-y-2'
                }`}
              >
                <img
                  src={src}
                  alt="Foto compartida por invitado"
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
                <p className="truncate px-2 py-1 text-[9px] font-semibold text-[#585E58]">
                  Mesa {idx + 1} · Aprobada
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {kind === 'play' && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-[#EDE5D8] bg-white p-3.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#826735]">
              <span>Preguntas en Vivo</span>
              <span>+100 pts</span>
            </div>
            <p className="mt-1 text-xs font-semibold text-[#193B32]">
              ¿En qué ciudad se comprometieron los novios?
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EDE5D8]">
              <div
                className="h-full rounded-full bg-[#B99A61] transition-all duration-700"
                style={{ width: `${90 - activeStep * 20}%` }}
              />
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px]">
              <div
                className={`rounded-lg border px-2.5 py-1.5 font-semibold transition-colors ${
                  activeStep >= 1
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                    : 'border-[#EDE5D8] bg-[#FAF8F3]'
                }`}
              >
                Cartagena {activeStep >= 1 ? '✓' : ''}
              </div>
              <div className="rounded-lg border border-[#EDE5D8] bg-[#FAF8F3] px-2.5 py-1.5 text-[#585E58]">
                Villa de Leyva
              </div>
            </div>
          </div>

          <div className="space-y-1.5 rounded-2xl bg-[#193B32] p-3.5 text-[#FAF8F3]">
            <div className="flex items-center justify-between text-[10px] text-[#B99A61]">
              <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider">
                <Trophy className="h-3 w-3" /> Competencia por mesas
              </span>
              <span>En vivo</span>
            </div>
            {[
              { name: 'Mesa 1 · Padrinos', pct: 86 + (activeStep % 2) * 8 },
              { name: 'Mesa 3 · Olivos', pct: 74 + (activeStep % 3) * 6 },
            ].map((row) => (
              <div key={row.name} className="space-y-1">
                <div className="flex justify-between text-[10px]">
                  <span>{row.name}</span>
                  <span className="font-mono font-bold">{row.pct * 5} pts</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#B99A61] transition-all duration-700"
                    style={{ width: `${Math.min(100, row.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {kind === 'dj' && (
        <div className="space-y-2.5 rounded-2xl bg-[#161922] p-4 text-[#FAF8F3]">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#B99A61]">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <Disc3
                className={`h-3.5 w-3.5 ${
                  !reducedMotion && isVisible ? 'animate-spin' : ''
                }`}
                style={{ animationDuration: '6s' }}
              />
              Cabina Musical Interactiva
            </span>
            <span>Votación abierta</span>
          </div>
          {[
            { title: 'La Bicicleta · Carlos Vives', votes: 18 + activeStep * 2, pct: 84 },
            { title: 'Vivir Mi Vida · Marc Anthony', votes: 14 + activeStep, pct: 68 },
            { title: 'Danza Kuduro · Don Omar', votes: 11, pct: 52 },
          ].map((song, i) => (
            <div key={song.title} className="space-y-1 rounded-xl bg-white/5 p-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="truncate font-semibold">{song.title}</span>
                <span className="ml-2 shrink-0 font-mono text-[10px] text-[#B99A61]">
                  {song.votes} votos
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#B99A61] to-[#EDE5D8] transition-all duration-700"
                  style={{ width: `${Math.min(100, song.pct + (i === 0 ? activeStep * 3 : 0))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {kind === 'live' && (
        <div className="rounded-2xl border-2 border-[#B99A61]/40 bg-[#193B32] p-4 text-[#FAF8F3] shadow-lg">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#B99A61]">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <MonitorPlay className="h-3.5 w-3.5" /> Pantalla del Salón
            </span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] text-white">
              En vivo
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <img
              src="/images/steps/step-4-disfruta.jpg"
              alt="Proyección en pantalla gigante"
              loading="lazy"
              className="col-span-2 aspect-video w-full rounded-xl object-cover"
            />
            <div className="flex flex-col justify-between rounded-xl bg-black/25 p-2.5 text-center">
              <Sparkles className="mx-auto h-4 w-4 text-[#B99A61]" />
              <div>
                <p className="font-serif text-lg font-bold leading-none text-[#B99A61]">
                  02:{48 - activeStep}
                </p>
                <p className="mt-1 text-[8px] uppercase tracking-wider opacity-80">
                  Hora Loca
                </p>
              </div>
            </div>
          </div>
          <p className="mt-2.5 rounded-xl bg-black/20 px-3 py-2 font-serif text-xs italic text-[#EDE5D8]">
            “¡Que sean inmensamente felices! — Familia Mendoza”
          </p>
        </div>
      )}

      {kind === 'album' && (
        <div className="space-y-3 rounded-2xl border border-[#EDE5D8] bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="font-serif text-lg font-semibold text-[#193B32]">
              Álbum y Dedicatorias
            </p>
            <Heart className="h-4 w-4 text-[#B99A61]" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <img
              src="/images/steps/step-5-conserva.jpg"
              alt="Álbum familiar de recuerdos"
              loading="lazy"
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
            <div className="flex flex-col justify-between rounded-xl bg-[#FAF8F3] p-2.5">
              <p className="font-serif text-xs italic leading-relaxed text-[#193B32]">
                “Gracias por regalarnos una noche inolvidable.”
              </p>
              <p className="text-[10px] font-semibold text-[#826735]">
                — Tía Carolina · Mesa 2
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
