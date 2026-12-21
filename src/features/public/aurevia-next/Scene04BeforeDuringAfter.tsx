import { AureviaAmbient3D, AureviaTextReveal } from '@/animations';

/**
 * TRANSICIÓN TIPOGRÁFICA — ESCENA #recorrido
 * Promesa comercial minimalista optimizada Mobile First entre «El arte de Celebrar»
 * y «Antes del evento», animada con AureviaTextReveal (reinicio bidireccional con scroll)
 * y AureviaAmbient3D.
 */
export function Scene04BeforeDuringAfter({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <section
      id="recorrido"
      aria-labelledby="recorrido-titulo"
      className="relative flex min-h-[46svh] w-full items-center justify-center overflow-x-clip bg-[#080808] px-4 py-14 text-center sm:min-h-[52svh] sm:px-8 sm:py-20 lg:min-h-[58svh] lg:py-28"
    >
      <AureviaAmbient3D section="recorrido" reducedMotion={reducedMotion} />

      {/* Iluminación radial cálida extremadamente sutil detrás de la frase */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 54% at 50% 48%, rgba(215, 189, 145, 0.09) 0%, rgba(185, 154, 101, 0.03) 48%, transparent 76%)',
        }}
      />

      {/* Suavizado inferior hacia la siguiente sección */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-b from-transparent to-[#141210]/70 sm:h-16"
      />

      <div className="relative z-10 mx-auto w-[90%] max-w-[1160px]">
        <AureviaTextReveal
          as="h2"
          id="recorrido-titulo"
          reducedMotion={reducedMotion}
          className="font-serif text-[clamp(2rem,calc(1.35rem+4vw),5.15rem)] font-light leading-[1.1] tracking-[-0.022em] text-[#FAF7F2]"
        >
          <span className="block">Haremos única, fácil</span>
          <span
            className="mt-1 block italic text-[#DFC69C]"
            style={{ textShadow: '0 0 22px rgba(215, 189, 145, 0.22)' }}
          >
            e inolvidable
          </span>
          <span className="mt-1 block">tu celebración.</span>
        </AureviaTextReveal>
      </div>
    </section>
  );
}
