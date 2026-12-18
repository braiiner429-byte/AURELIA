import { lazy, Suspense } from 'react';
import type { InvitationConfig } from '@/types/template.types';
import { OPENING_COLLECTION, type CollectionOpeningId } from './openingCatalog';
import { OpeningShell } from './OpeningShell';

const LazySobreSignature = lazy(() =>
  import('./SobreSignatureOverlay').then((m) => ({ default: m.SobreSignatureScene })),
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
  onOpeningStart?: (withSound: boolean) => void;
  onEnter: (withSound: boolean) => void;
}

export function CollectionOpeningOverlay({
  openingId,
  config,
  signedUrls,
  onOpeningStart,
  onEnter,
}: CollectionOpeningOverlayProps) {
  const meta = OPENING_COLLECTION.find((item) => item.id === openingId);
  const hasAudio = Boolean(
    config.audio?.enabled && (config.audio.customTrackPath || config.audio.trackId),
  );

  return (
    <OpeningShell
      config={config}
      signedUrls={signedUrls}
      defaultDurationMs={meta?.defaultDurationMs ?? 2400}
      onOpeningStart={onOpeningStart}
      onEnter={onEnter}
    >
      {(ctx) => (
        <Suspense
          fallback={
            <div className="h-full w-full" style={{ backgroundColor: ctx.bg }} />
          }
        >
          {openingId === 'envelope_seal' && (
            <LazySobreSignature ctx={ctx} onEnvelopeClick={() => ctx.triggerOpen(hasAudio)} />
          )}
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
