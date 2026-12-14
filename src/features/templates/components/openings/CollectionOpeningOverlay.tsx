import { lazy, Suspense } from 'react';
import type { InvitationConfig } from '@/types/template.types';
import { OPENING_COLLECTION, type CollectionOpeningId } from './openingCatalog';
import { OpeningShell } from './OpeningShell';

const LazySignatureGommage = lazy(() =>
  import('../gommage/SignatureGommageOverlay').then((m) => ({ default: m.SignatureGommageOverlay })),
);
const LazyKineticEditorial = lazy(() =>
  import('./LightweightOpenings').then((m) => ({ default: m.KineticEditorialScene })),
);
const LazyCinematicAperture = lazy(() =>
  import('./LightweightOpenings').then((m) => ({ default: m.CinematicApertureScene })),
);
const LazyLightSculpture = lazy(() =>
  import('./LightweightOpenings').then((m) => ({ default: m.LightSculptureScene })),
);
const LazyFocusReveal = lazy(() =>
  import('./LightweightOpenings').then((m) => ({ default: m.FocusRevealScene })),
);
const LazyAurora = lazy(() =>
  import('./AtmosphericOpenings').then((m) => ({ default: m.AuroraScene })),
);
const LazySpatialMemories = lazy(() =>
  import('./AtmosphericOpenings').then((m) => ({ default: m.SpatialMemoriesScene })),
);
const LazyLiquidLuxury = lazy(() =>
  import('./MaterialOpenings').then((m) => ({ default: m.LiquidLuxuryScene })),
);
const LazyCrystalRefraction = lazy(() =>
  import('./MaterialOpenings').then((m) => ({ default: m.CrystalRefractionScene })),
);
const LazySilkMotion = lazy(() =>
  import('./MaterialOpenings').then((m) => ({ default: m.SilkMotionScene })),
);

interface CollectionOpeningOverlayProps {
  openingId: CollectionOpeningId;
  config: InvitationConfig;
  signedUrls: Record<string, string>;
  onEnter: (withSound: boolean) => void;
}

export function CollectionOpeningOverlay({
  openingId,
  config,
  signedUrls,
  onEnter,
}: CollectionOpeningOverlayProps) {
  const fallbackNode = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: config.theme.backgroundColor, color: config.theme.textColor }}
    >
      <button
        type="button"
        onClick={() => onEnter(false)}
        className="rounded-full border px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em]"
        style={{ borderColor: config.theme.accentColor }}
      >
        Abrir invitación
      </button>
    </div>
  );

  if (openingId === 'signature_gommage') {
    return (
      <Suspense fallback={fallbackNode}>
        <LazySignatureGommage config={config} signedUrls={signedUrls} onEnter={onEnter} />
      </Suspense>
    );
  }

  const meta = OPENING_COLLECTION.find((item) => item.id === openingId);

  return (
    <OpeningShell
      config={config}
      signedUrls={signedUrls}
      defaultDurationMs={meta?.defaultDurationMs ?? 2400}
      onEnter={onEnter}
    >
      {(ctx) => (
        <Suspense fallback={null}>
          {openingId === 'kinetic_editorial' && <LazyKineticEditorial ctx={ctx} />}
          {openingId === 'cinematic_aperture' && <LazyCinematicAperture ctx={ctx} />}
          {openingId === 'light_sculpture' && <LazyLightSculpture ctx={ctx} />}
          {openingId === 'focus_reveal' && <LazyFocusReveal ctx={ctx} />}
          {openingId === 'aurora_veil' && <LazyAurora ctx={ctx} />}
          {openingId === 'spatial_memories' && <LazySpatialMemories ctx={ctx} />}
          {openingId === 'liquid_luxury' && <LazyLiquidLuxury ctx={ctx} />}
          {openingId === 'crystal_refraction' && <LazyCrystalRefraction ctx={ctx} />}
          {openingId === 'silk_motion' && <LazySilkMotion ctx={ctx} />}
        </Suspense>
      )}
    </OpeningShell>
  );
}
