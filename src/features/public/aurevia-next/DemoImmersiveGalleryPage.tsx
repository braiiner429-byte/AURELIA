import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight, Eye, Sparkles } from 'lucide-react';
import { usePageSeo } from '@/lib/seo';
import { AureviaEmblemAnimated } from './AureviaEmblemAnimated';
import {
  AureviaImmersiveGallery,
  type ImmersiveGalleryStage,
} from './AureviaImmersiveGallery';
import { IMMERSIVE_CATEGORY_SHORTCUTS } from './immersiveGalleryConfig';
import { useWebVitalsProbe } from './useWebVitalsProbe';

const STAGE_LABELS: Record<ImmersiveGalleryStage, string> = {
  A: 'Etapa A · Entrada 3D',
  B: 'Etapa B · Formación',
  C: 'Etapa C · Revelación',
  D: 'Etapa D · El Arte de Celebrar',
  E: 'Etapa E · Transición',
};

const STAGE_TARGET_PROGRESS: Record<ImmersiveGalleryStage, number> = {
  A: 0.12,
  B: 0.34,
  C: 0.50,
  D: 0.76,
  E: 0.95,
};

/**
 * Ruta local aislada `/demo/immersive-gallery` para evaluar y aprobar visualmente
 * la sección tridimensional «EL ARTE DE CELEBRAR» antes de integrarla en la portada principal.
 */
export function DemoImmersiveGalleryPage() {
  usePageSeo({
    title: 'El Arte de Celebrar — Galería Editorial 3D · AUREVIA NEXT',
    description:
      'Vista previa local aislada de la galería editorial tridimensional El Arte de Celebrar de Aurevia.',
    canonicalPath: '/demo/immersive-gallery',
    noindex: true,
  });

  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const perfEnabled = params.get('perf') === '1';
  const stageParam = params.get('stage')?.toUpperCase() as ImmersiveGalleryStage | undefined;
  const vitals = useWebVitalsProbe(perfEnabled);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeStage, setActiveStage] = useState<ImmersiveGalleryStage>('A');
  const progressSpanRef = useRef<HTMLSpanElement>(null);

  const jumpToStage = useCallback((target: ImmersiveGalleryStage, smooth = true) => {
    const galleryEl = document.getElementById('arte-de-celebrar');
    if (!galleryEl) return;

    const travel = Math.max(0, galleryEl.offsetHeight - window.innerHeight);
    if (travel > 0) {
      const ratio = STAGE_TARGET_PROGRESS[target];
      const y = Math.round(galleryEl.offsetTop + travel * ratio);
      window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' });
      if (!smooth) {
        ScrollTrigger.update();
      }
      return;
    }

    galleryEl.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  }, []);

  useEffect(() => {
    if (!stageParam || !(stageParam in STAGE_TARGET_PROGRESS)) return;
    const t1 = window.setTimeout(() => jumpToStage(stageParam, false), 100);
    const t2 = window.setTimeout(() => jumpToStage(stageParam, false), 360);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [stageParam, jumpToStage]);

  const handleStageChange = useCallback((st: ImmersiveGalleryStage, prog: number) => {
    setActiveStage((prev) => (prev === st ? prev : st));
    if (progressSpanRef.current) {
      progressSpanRef.current.textContent = `${Math.round(prog * 100)}%`;
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#020202] text-[#FAF7F2] selection:bg-[#C6A56B]/30 selection:text-[#FAF7F2]">
      {perfEnabled && (
        <aside
          id="aurevia-perf-hud"
          aria-label="Métricas Web Vitals"
          className="fixed top-16 left-4 z-50 border border-[#C6A56B]/55 bg-[#020202]/94 px-3.5 py-2 font-mono text-[11px] text-[#FAF7F2]"
        >
          LCP:{vitals.lcpMs ?? 'pending'}ms | CLS:{vitals.cls} | INP:{vitals.inpMs ?? 0}ms
        </aside>
      )}

      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#020202]/95">
        <div className="mx-auto flex h-14 max-w-[1480px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-8">
          <Link to="/" aria-label="Volver a Aurevia Inicio" className="shrink-0">
            <AureviaEmblemAnimated tone="light" size="nav" />
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            {(['A', 'B', 'C', 'D', 'E'] as const).map((st) => {
              const isCurrent = activeStage === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => jumpToStage(st)}
                  className={`px-2.5 py-1 text-[10px] font-medium tracking-[0.18em] uppercase transition ${
                    isCurrent
                      ? 'border-b border-[#C6A56B] text-[#FAF7F2]'
                      : 'text-[#EAE0D0]/55 hover:text-[#FAF7F2]'
                  }`}
                >
                  {st === 'A'
                    ? 'A · Entrada'
                    : st === 'B'
                      ? 'B · Formación'
                      : st === 'C'
                        ? 'C · Revelación'
                        : st === 'D'
                          ? 'D · Clímax'
                          : 'E · Salida'}
                </button>
              );
            })}
            <span
              ref={progressSpanRef}
              className="ml-2 w-9 text-right font-mono text-[10px] text-[#C6A56B]/85"
            >
              0%
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReducedMotion((v) => !v)}
              aria-pressed={reducedMotion}
              className="inline-flex min-h-[34px] items-center gap-1.5 border border-white/15 bg-white/[0.03] px-2.5 text-[10px] font-medium tracking-[0.16em] text-[#EAE0D0]/85 uppercase transition hover:border-[#C6A56B]/60 hover:text-[#FAF7F2]"
            >
              <Eye className="h-3.5 w-3.5 text-[#C6A56B]" />
              <span className="hidden sm:inline">
                {reducedMotion ? 'Modo estático' : 'Movimiento 3D'}
              </span>
            </button>

            <Link
              to="/experiencias?cat=wedding&plan=memories"
              className="inline-flex min-h-[34px] items-center gap-1.5 border border-[#C6A56B] bg-[#C6A56B] px-3 text-[10px] font-bold tracking-[0.16em] text-[#020202] uppercase transition hover:bg-[#DFC08A]"
            >
              <span>Selector</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative flex h-[86svh] min-h-[540px] flex-col items-center justify-center overflow-x-clip bg-[#020202] px-5 pt-16 text-center">
          <p className="inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.32em] text-[#C6A56B] uppercase">
            <Sparkles className="h-3 w-3" />
            <span>Vista Previa Local · Sección Editorial 3D</span>
          </p>

          <h1 className="mt-4 max-w-2xl font-serif text-3xl font-light tracking-[-0.015em] text-[#FAF7F2]/95 sm:text-5xl">
            Desplaza para recorrer la formación tridimensional de{' '}
            <span className="italic text-[#C6A56B]">El arte de Celebrar</span>
          </h1>

          <p className="mt-3.5 max-w-xl text-xs leading-relaxed text-[#EAE0D0]/68 sm:text-sm">
            {STAGE_LABELS[activeStage]} — Interactúa con cualquier fotografía para iluminar su plano y acceder al configurador comercial de Aurevia.
          </p>

          <button
            type="button"
            onClick={() => jumpToStage('D')}
            className="mt-7 inline-flex min-h-[40px] items-center gap-2 border border-[#C6A56B]/50 px-5 text-[10px] font-semibold tracking-[0.22em] text-[#EAE0D0] uppercase transition hover:border-[#C6A56B] hover:text-[#FAF7F2]"
          >
            <span>Ir al clímax compositivo</span>
            <ArrowDown className="h-3.5 w-3.5 text-[#C6A56B]" />
          </button>
        </section>

        <AureviaImmersiveGallery
          id="arte-de-celebrar"
          reducedMotion={reducedMotion}
          onStageChange={handleStageChange}
        />

        <section
          aria-label="Continuación hacia experiencias comerciales de Aurevia"
          className="relative border-t border-white/10 bg-gradient-to-b from-[#020202] to-[#0B0907] px-5 py-24 text-center sm:px-9 sm:py-32"
        >
          <div className="mx-auto max-w-3xl">
            <p className="text-[10px] font-semibold tracking-[0.3em] text-[#C6A56B] uppercase">
              Seis Universos · Tres Planes Oficiales
            </p>
            <h2 className="mt-3 font-serif text-3xl font-light tracking-[-0.02em] text-[#FAF7F2] sm:text-5xl">
              Diseña tu celebración a medida en Aurevia
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#EAE0D0]/75 sm:text-base">
              Cada fotografía de la galería conecta directamente con las seis categorías y los tres planes oficiales (Invita, Recuerda y Celebra) sin alterar las rutas comerciales activas.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-2.5">
              {IMMERSIVE_CATEGORY_SHORTCUTS.map((cat) => (
                <Link
                  key={cat.id}
                  to={cat.href}
                  className="inline-flex min-h-[42px] items-center gap-2 border border-[#C6A56B]/35 bg-white/[0.02] px-4 text-xs font-medium tracking-[0.18em] text-[#FAF7F2] uppercase transition hover:border-[#C6A56B] hover:bg-[#C6A56B] hover:text-[#020202]"
                >
                  <span>{cat.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
