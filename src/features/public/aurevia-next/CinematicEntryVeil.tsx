import { useCallback, useEffect, useState } from 'react';

const INTRO_SESSION_KEY = 'aurevia_next_marble_relief_seen_v1';

// Geometría oficial exacta de AUREVIA (AureviaLogo.tsx × 10 en espacio 320×320, centrado en 280,260 de un lienzo 560×560)
// En coordenadas locales 320×320: círculo cx=160 cy=160 r=140, A = M160 65 L225 235 H196 L181 193 H139 L124 235 H95 L160 65 Z / hueco M146 171 H174 L160 126 Z
const OFFICIAL_A_COMPOUND_PATH =
  'M160 65L225 235H196L181 193H139L124 235H95L160 65ZM146 171H174L160 126L146 171Z';
const OFFICIAL_A_OUTER_BEVEL_PATH =
  'M160 65L225 235H196L181 193H139L124 235H95Z';

interface CinematicEntryVeilProps {
  reducedMotion: boolean;
  replayNonce?: number;
}

interface LaurelLeafSpec {
  x: number;
  y: number;
  rot: number;
  scale: number;
  flip?: boolean;
  heroMacro?: boolean;
}

// Corona clásica de laurel tallada en piedra que enmarca el símbolo oficial (r=140 -> corona en r≈182..204)
const LEFT_LAUREL_BOUGH: LaurelLeafSpec[] = [
  { x: 214, y: 428, rot: -68, scale: 1.18, heroMacro: true },
  { x: 158, y: 392, rot: -42, scale: 1.28, flip: true, heroMacro: true },
  { x: 118, y: 336, rot: -18, scale: 1.22, heroMacro: true },
  { x: 96, y: 268, rot: 8, scale: 1.16, flip: true },
  { x: 102, y: 196, rot: 32, scale: 1.1 },
  { x: 132, y: 132, rot: 54, scale: 1.02, flip: true },
  { x: 182, y: 86, rot: 74, scale: 0.92 },
];

const RIGHT_LAUREL_BOUGH: LaurelLeafSpec[] = LEFT_LAUREL_BOUGH.map((leaf) => ({
  x: 560 - leaf.x,
  y: leaf.y,
  rot: -leaf.rot,
  scale: leaf.scale,
  flip: !leaf.flip,
  heroMacro: false,
}));

function CarvedLaurelLeaf({ x, y, rot, scale, flip }: LaurelLeafSpec) {
  const sx = flip ? -scale : scale;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${sx} ${scale})`}>
      {/* Sombra proyectada del cincel sobre la losa de mármol */}
      <path
        d="M0 -34 C14 -20 18 -2 12 18 C7 29 2 35 0 38 C-2 35 -7 29 -12 18 C-18 -2 -14 -20 0 -34 Z"
        transform="translate(3.2 4.4)"
        fill="#8A7963"
        fillOpacity="0.42"
      />
      {/* Faceta iluminada (izquierda, recibe luz rasante cálida) */}
      <path
        d="M0 -34 C-14 -20 -18 -2 -12 18 C-7 29 -2 35 0 38 L0 -34 Z"
        fill="url(#laurelLitStone)"
      />
      {/* Faceta en penumbra escultórica (derecha, da volumen de bajorrelieve) */}
      <path
        d="M0 -34 C14 -20 18 -2 12 18 C7 29 2 35 0 38 L0 -34 Z"
        fill="url(#laurelShadeStone)"
      />
      {/* Arista central tallada (nervio principal) y venas secundarias legibles en móvil */}
      <path
        d="M0 -33 L0 36"
        stroke="#FFFDF9"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeOpacity="0.92"
      />
      <path
        d="M0 -18 L-9 -8 M0 -6 L-11 5 M0 7 L-9 17 M0 -16 L9 -6 M0 -4 L11 7 M0 9 L8 18"
        stroke="#9B8971"
        strokeWidth="1.05"
        strokeLinecap="round"
        strokeOpacity="0.62"
      />
      {/* Filo biselado de mármol */}
      <path
        d="M0 -34 C-14 -20 -18 -2 -12 18 C-7 29 -2 35 0 38 C2 35 7 29 12 18 C18 -2 14 -20 0 -34 Z"
        stroke="#FFFDF8"
        strokeWidth="0.75"
        strokeOpacity="0.7"
      />
    </g>
  );
}

function shouldPlayOnLoad(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('intro') === '1') return true;
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
  } catch {
    return true;
  }
}

function markIntroSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
  } catch {
    // Ignorar errores de almacenamiento privado
  }
}

/**
 * ESCENA DE APERTURA CINEMATOGRÁFICA — «EL RELIEVE COBRA VIDA» (3,0 s)
 * - 0,0–0,8 s: Primerísimo plano sobre hoja de laurel tallada en mármol marfil con luz lateral cálida.
 * - 0,8–1,9 s: Retroceso continuo con deriva lateral; el laurel pasa al primer plano 2.5D y descubre
 *              el símbolo oficial exacto de AUREVIA; una línea champagne recorre una vez su bisel.
 * - 1,9–3,0 s: Estabilización frontal, aparición de la firma AUREVIA y apertura por máscara circular
 *              desde el centro exacto del emblema hacia la fotografía central de la portada.
 */
export function CinematicEntryVeil({
  reducedMotion,
  replayNonce = 0,
}: CinematicEntryVeilProps) {
  const [mode, setMode] = useState<'playing' | 'static-brief' | 'hidden'>(() => {
    if (!shouldPlayOnLoad()) return 'hidden';
    return reducedMotion ? 'static-brief' : 'playing';
  });
  const [runKey, setRunKey] = useState(0);

  const finishIntro = useCallback(() => {
    markIntroSeen();
    setMode('hidden');
  }, []);

  // Soporte para repetir la apertura bajo demanda durante la revisión
  useEffect(() => {
    if (replayNonce <= 0) return;
    setRunKey((k) => k + 1);
    setMode(reducedMotion ? 'static-brief' : 'playing');
  }, [replayNonce, reducedMotion]);

  // Temporizador maestro (3,05 s en modo completo; 0,45 s estático en movimiento reducido) + fail-safe
  useEffect(() => {
    if (mode === 'hidden') return;
    const durationMs = mode === 'static-brief' ? 450 : 3050;
    const timer = window.setTimeout(finishIntro, durationMs);
    return () => window.clearTimeout(timer);
  }, [mode, runKey, finishIntro]);

  // Salida inmediata con tecla Escape
  useEffect(() => {
    if (mode === 'hidden') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, finishIntro]);

  if (mode === 'hidden') return null;

  const isStatic = mode === 'static-brief';

  return (
    <div
      key={runKey}
      role="region"
      aria-label="Apertura escultórica AUREVIA"
      className={`pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none ${
        isStatic ? 'an-marble-veil-static' : 'an-marble-veil-iris'
      }`}
    >
      {/* Losa de mármol Pentélico marfil + iluminación cálida de museo */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 38% 34%, #FCF9F2 0%, #EFE8DC 46%, #DFD3C0 84%, #CFC0AA 100%)',
        }}
      />

      {/* Moldura arquitectónica griega exterior (visible en el encuadre ampliado de escritorio) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 hidden border border-[#B9A78E]/45 sm:inset-10 md:block"
      >
        <div className="absolute inset-2 border border-[#FFFDF9]/65" />
      </div>

      {/* Haz de luz lateral de museo a pantalla completa (sin bordes rectangulares visibles) */}
      {!isStatic && (
        <div
          aria-hidden="true"
          className="an-marble-raking-light pointer-events-none absolute -inset-[45%] mix-blend-soft-light"
          style={{
            background:
              'linear-gradient(108deg, rgba(42,33,24,0.34) 0%, rgba(255,248,232,0) 36%, rgba(255,251,242,0.88) 49%, rgba(227,195,135,0.48) 54%, rgba(42,33,24,0) 68%, rgba(32,25,18,0.36) 100%)',
          }}
        />
      )}

      {/* RIG DE CÁMARA CONTINUA 2.5D (3,0 s) */}
      <div className="relative flex h-full w-full items-center justify-center [perspective:950px]">
        <div
          className={`relative flex flex-col items-center justify-center [transform-style:preserve-3d] ${
            isStatic ? '' : 'an-marble-camera-rig'
          }`}
        >
          {/* Escultura principal en bajorrelieve: 86vw en móvil vertical, ampliada en escritorio */}
          <div className="relative h-[min(86vw,350px)] w-[min(86vw,350px)] sm:h-[470px] sm:w-[470px] lg:h-[540px] lg:w-[540px] [transform-style:preserve-3d]">
            {/* PLANO BASE DE LA LOSA: Vetas sutiles + Emblema oficial tallado */}
            <svg
              viewBox="0 0 560 560"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full overflow-visible"
            >
              <defs>
                {/* Textura mate micro-porosa de piedra/mármol sin imágenes externas */}
                <filter id="aureviaMarbleReliefGrain" x="-8%" y="-8%" width="116%" height="116%">
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.018 0.032"
                    numOctaves="3"
                    seed="11"
                    result="veins"
                  />
                  <feColorMatrix
                    in="veins"
                    type="matrix"
                    values="0 0 0 0 0.72  0 0 0 0 0.65  0 0 0 0 0.55  0 0 0 0.11 0"
                    result="softVeins"
                  />
                  <feComposite in="softVeins" in2="SourceGraphic" operator="atop" />
                </filter>

                <linearGradient id="marbleCarvedLit" x1="95" y1="65" x2="225" y2="235" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#FFFEFA" />
                  <stop offset="0.52" stopColor="#F2EBE0" />
                  <stop offset="1" stopColor="#DDD0BC" />
                </linearGradient>

                <linearGradient id="marbleCarvedShade" x1="120" y1="75" x2="225" y2="235" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#D8C9B2" />
                  <stop offset="0.58" stopColor="#BDA98E" />
                  <stop offset="1" stopColor="#9C876C" />
                </linearGradient>

                <linearGradient id="laurelLitStone" x1="-16" y1="-34" x2="4" y2="38" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#FFFDF8" />
                  <stop offset="0.55" stopColor="#EFE6D7" />
                  <stop offset="1" stopColor="#D9CBB6" />
                </linearGradient>

                <linearGradient id="laurelShadeStone" x1="-2" y1="-34" x2="18" y2="38" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#DFD1BC" />
                  <stop offset="0.6" stopColor="#C1AE93" />
                  <stop offset="1" stopColor="#9E8A6F" />
                </linearGradient>

                <linearGradient id="champagneBevelLight" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop stopColor="#FFF8E8" />
                  <stop offset="0.5" stopColor="#E3C387" />
                  <stop offset="1" stopColor="#B89252" />
                </linearGradient>

                {/* Máscara exacta del símbolo «A» oficial (proporción idéntica a AureviaLogo.tsx) */}
                <clipPath id="officialAureviaMarbleClip">
                  <path fillRule="evenodd" clipRule="evenodd" d={OFFICIAL_A_COMPOUND_PATH} />
                </clipPath>
              </defs>

              {/* Medallón circular hundido de museo en la losa */}
              <circle
                cx="280"
                cy="256"
                r="222"
                fill="#EDE4D5"
                fillOpacity="0.65"
                filter="url(#aureviaMarbleReliefGrain)"
              />
              <circle
                cx="280"
                cy="256"
                r="222"
                stroke="#C5B39B"
                strokeWidth="1.2"
                strokeOpacity="0.65"
              />
              <circle
                cx="281.5"
                cy="257.5"
                r="222"
                stroke="#FFFDF9"
                strokeWidth="1.1"
                strokeOpacity="0.75"
              />

              {/* SÍMBOLO OFICIAL AUREVIA TALLADO EN MÁRMOL (trasladado +120,+96 => centro en 280,256) */}
              <g transform="translate(120 96)">
                {/* Sombra proyectada del aro oficial r=140 */}
                <circle
                  cx="163.5"
                  cy="164.5"
                  r="140"
                  stroke="#8D7B64"
                  strokeOpacity="0.42"
                  strokeWidth="10"
                />
                {/* Cuerpo biselado del aro oficial r=140 */}
                <circle
                  cx="160"
                  cy="160"
                  r="140"
                  stroke="url(#marbleCarvedLit)"
                  strokeWidth="9.5"
                />
                {/* Arista de luz superior-izquierda del aro */}
                <circle
                  cx="158.8"
                  cy="158.8"
                  r="140"
                  stroke="#FFFDF9"
                  strokeOpacity="0.88"
                  strokeWidth="2"
                />
                {/* Surco interior cincelado */}
                <circle
                  cx="160"
                  cy="160"
                  r="135"
                  stroke="#9E8B72"
                  strokeOpacity="0.55"
                  strokeWidth="1.1"
                />

                {/* Sombra proyectada de la «A» oficial sobre el fondo de piedra */}
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d={OFFICIAL_A_COMPOUND_PATH}
                  transform="translate(4.2 5.4)"
                  fill="#84725B"
                  fillOpacity="0.44"
                />

                {/* Facetas prismáticas de mármol tallado dentro de la silueta exacta de la «A» */}
                <g clipPath="url(#officialAureviaMarbleClip)">
                  {/* Base general iluminada */}
                  <rect x="88" y="58" width="144" height="184" fill="url(#marbleCarvedLit)" />

                  {/* Faceta interior derecha del asta izquierda (en sombra de cincel) */}
                  <polygon points="160,96 146,171 139,193 124,235 109.5,235 160,65" fill="url(#marbleCarvedShade)" />

                  {/* Faceta izquierda del asta derecha (en penumbra media) */}
                  <polygon points="160,65 160,126 174,171 181,193 196,235 210.5,235" fill="#CFC0AA" />

                  {/* Faceta exterior derecha del asta derecha (luz reflejada cálida) */}
                  <polygon points="160,65 210.5,235 225,235" fill="#F8F3EA" />

                  {/* Bisel inferior del travesaño horizontal (sombra de talla en V) */}
                  <polygon points="142.5,182 177.5,182 184,195 136,195" fill="#B29D80" />

                  {/* Bisel superior del travesaño horizontal (arista iluminada) */}
                  <polygon points="145,170 175,170 177.5,182 142.5,182" fill="#FFFDF9" />

                  {/* Aristas dorsales de cincel (crestas de mármol) */}
                  <path
                    d="M160 65 L109.5 235 M160 65 L210.5 235 M142.5 182 H177.5"
                    stroke="#FFFDF9"
                    strokeWidth="1.4"
                    strokeOpacity="0.86"
                  />
                </g>

                {/* Contorno fino de talla de la «A» oficial */}
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d={OFFICIAL_A_COMPOUND_PATH}
                  stroke="#9C8970"
                  strokeOpacity="0.48"
                  strokeWidth="1"
                />

                {/* LÍNEA DE LUZ CHAMPAGNE (0,8–1,9 s): recorre UNA SOLA VEZ el bisel real del emblema */}
                {!isStatic && (
                  <>
                    <circle
                      cx="160"
                      cy="160"
                      r="140"
                      pathLength={1}
                      stroke="url(#champagneBevelLight)"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      className="an-marble-bevel-ring"
                    />
                    <path
                      d={OFFICIAL_A_OUTER_BEVEL_PATH}
                      pathLength={1}
                      stroke="url(#champagneBevelLight)"
                      strokeWidth="3.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="an-marble-bevel-glyph"
                    />
                  </>
                )}
              </g>
            </svg>

            {/* PLANO 2.5D EN PRIMER PLANO: Corona de laurel tallada en piedra (pasa frente al lente) */}
            <svg
              viewBox="0 0 560 560"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible ${
                isStatic ? '' : 'an-marble-laurel-plane'
              }`}
            >
              {/* Tallos curvos tallados */}
              <path
                d="M254 446 C154 426 92 344 96 244 C99 166 142 106 198 78"
                stroke="#B8A58B"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M306 446 C406 426 468 344 464 244 C461 166 418 106 362 78"
                stroke="#9F8C73"
                strokeWidth="3.2"
                strokeLinecap="round"
              />

              {/* Lazo escultórico inferior */}
              <path
                d="M248 444 Q280 458 312 444"
                stroke="#C5A46D"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {LEFT_LAUREL_BOUGH.map((leaf, idx) => (
                <CarvedLaurelLeaf key={`l-${idx}`} {...leaf} />
              ))}
              {RIGHT_LAUREL_BOUGH.map((leaf, idx) => (
                <CarvedLaurelLeaf key={`r-${idx}`} {...leaf} />
              ))}
            </svg>
          </div>

          {/* FIRMA OFICIAL AUREVIA (aparece en 1,9–3,0 s cuando la cámara ya estabilizó la silueta) */}
          <div
            className={`mt-2 flex flex-col items-center text-center sm:mt-3 ${
              isStatic ? 'opacity-100' : 'an-marble-signature-reveal'
            }`}
          >
            <span className="font-display text-2xl font-semibold tracking-[0.3em] text-[#261F1A] drop-shadow-[0_1px_0_rgba(255,253,249,0.85)] sm:text-3xl">
              AUREVIA
            </span>
            <span className="mt-1.5 font-serif text-xs italic tracking-[0.2em] text-[#7A664E] sm:text-sm">
              El arte de celebrar
            </span>
          </div>
        </div>
      </div>

      {/* Halo cálido sincronizado con la apertura central para fundir con la iluminación de la portada */}
      {!isStatic && (
        <div
          aria-hidden="true"
          className="an-marble-iris-glow pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(255,250,240,0.92) 0%, rgba(227,195,135,0.34) 26%, rgba(248,244,236,0) 62%)',
          }}
        />
      )}

      {/* Botón «Omitir» disponible desde el milisegundo 0,0 s + soporte Escape */}
      {!isStatic && (
        <button
          type="button"
          onClick={finishIntro}
          aria-label="Omitir animación de apertura"
          className="pointer-events-auto fixed bottom-6 right-6 z-[60] inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#8E7B63]/45 bg-[#FAF6EE]/90 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#261F1A] shadow-sm backdrop-blur-md transition hover:border-[#261F1A] hover:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#9A7842]"
        >
          <span>Omitir</span>
          <span className="hidden text-[9px] text-[#7A6855] sm:inline">Esc</span>
        </button>
      )}
    </div>
  );
}
