import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Play, RotateCcw, Sparkles } from 'lucide-react';
import { MotionPreferencesProvider } from '@/components/cinematic/MotionContext';
import { DEMO_EVENTS, type DemoSlug } from '@/features/demo/demoEventsData';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import {
  OPENING_COLLECTION,
  type CollectionOpeningId,
} from '@/features/templates/components/openings/openingCatalog';
import { SIGNATURE_PALETTES } from '@/features/templates/motion/signatureStudioCatalog';
import { usePageSeo } from '@/lib/seo';
import { motionConfigSchema } from '@/types/template.types';

const LAB_CELEBRATIONS: Array<{ slug: DemoSlug; label: string }> = [
  { slug: 'baby-shower-emma', label: 'Baby Shower · Emma' },
  { slug: 'boda-valeria-alejandro', label: 'Boda · Valeria & Alejandro' },
  { slug: 'xv-isabella', label: 'XV Años · Isabella' },
  { slug: 'cumpleanos-golden-night', label: 'Cumpleaños · Mateo 40' },
  { slug: 'graduacion-valentina', label: 'Graduación · Valentina' },
  { slug: 'aurevia-business-summit-2027', label: 'Corporativo · Summit 2027' },
];

export function OpeningsCollectionLabPage() {
  usePageSeo({ title: 'Aurevia Opening Collection 2026–2027 · Laboratorio', noindex: true });

  const [selectedOpening, setSelectedOpening] = useState<CollectionOpeningId>('kinetic_editorial');
  const [selectedSlug, setSelectedSlug] = useState<DemoSlug>('baby-shower-emma');
  const [paletteId, setPaletteId] = useState<string>('original');
  const [intensity, setIntensity] = useState<'sutil' | 'elegante' | 'deslumbrante'>('elegante');
  const [lightMode, setLightMode] = useState(false);
  const [replayKey, setReplayKey] = useState(1);
  const [showOverlay, setShowOverlay] = useState(true);

  const activeOpeningMeta = useMemo(
    () => OPENING_COLLECTION.find((o) => o.id === selectedOpening) ?? OPENING_COLLECTION[0],
    [selectedOpening],
  );

  const effectiveConfig = useMemo(() => {
    const base = DEMO_EVENTS[selectedSlug].config;
    const palette = SIGNATURE_PALETTES.find((p) => p[0] === paletteId);
    return {
      ...base,
      theme: palette
        ? {
            ...base.theme,
            primaryColor: palette[1],
            backgroundColor: palette[2],
            surfaceColor: palette[3],
            accentColor: palette[4],
            secondaryColor: palette[4],
            textColor: palette[5],
          }
        : base.theme,
      motion: motionConfigSchema.parse({
        ...(base.motion ?? {}),
        introType: selectedOpening,
        introFirstVisitOnly: false,
        introDurationMs: activeOpeningMeta.defaultDurationMs,
        gommageElement: selectedSlug === 'baby-shower-emma' ? 'name' : 'monogram',
        gommageIntensity: intensity,
      }),
    };
  }, [selectedSlug, paletteId, selectedOpening, activeOpeningMeta.defaultDurationMs, intensity]);

  const handleSelectOpening = (id: CollectionOpeningId) => {
    setSelectedOpening(id);
    setShowOverlay(true);
    setReplayKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#292D35]">
      <header className="sticky top-0 z-40 border-b border-[#E3E5E9] bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E5E9] px-3 py-1.5 text-xs font-semibold text-[#292D35] hover:border-[#C5A572]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Admin
            </Link>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9B7A47]">
                Aurevia Opening Collection 2026–2027
              </p>
              <h1 className="text-base font-bold text-[#292D35] sm:text-lg">
                Laboratorio de Aperturas (10 estilos)
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E3E5E9] bg-[#F8F9FB] px-3 py-1.5 text-xs font-medium">
              <input
                type="checkbox"
                checked={lightMode}
                onChange={(e) => setLightMode(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#202227]"
              />
              Modo ligero
            </label>
            <button
              type="button"
              onClick={() => {
                setShowOverlay(true);
                setReplayKey((k) => k + 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#202227] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#C5A572]" />
              Repetir apertura
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        {/* Panel de selección */}
        <aside className="space-y-5">
          {/* Celebración */}
          <div className="rounded-xl border border-[#E3E5E9] bg-white p-4">
            <label className="mb-1.5 block text-xs font-semibold text-[#666B75]">
              Celebración de prueba
            </label>
            <select
              value={selectedSlug}
              onChange={(e) => {
                setSelectedSlug(e.target.value as DemoSlug);
                setShowOverlay(true);
                setReplayKey((k) => k + 1);
              }}
              className="w-full rounded-lg border border-[#E3E5E9] bg-white px-3 py-2 text-sm text-[#292D35]"
            >
              {LAB_CELEBRATIONS.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.label}
                </option>
              ))}
            </select>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#666B75]">Paleta</label>
                <select
                  value={paletteId}
                  onChange={(e) => {
                    setPaletteId(e.target.value);
                    setShowOverlay(true);
                    setReplayKey((k) => k + 1);
                  }}
                  className="w-full rounded-lg border border-[#E3E5E9] bg-white px-2.5 py-2 text-xs text-[#292D35]"
                >
                  <option value="original">Original del evento</option>
                  {SIGNATURE_PALETTES.map((p) => (
                    <option key={p[0]} value={p[0]}>
                      {p[0]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#666B75]">Intensidad</label>
                <select
                  value={intensity}
                  onChange={(e) => {
                    setIntensity(e.target.value as 'sutil' | 'elegante' | 'deslumbrante');
                    setShowOverlay(true);
                    setReplayKey((k) => k + 1);
                  }}
                  className="w-full rounded-lg border border-[#E3E5E9] bg-white px-2.5 py-2 text-xs text-[#292D35]"
                >
                  <option value="sutil">Sutil</option>
                  <option value="elegante">Elegante</option>
                  <option value="deslumbrante">Deslumbrante</option>
                </select>
              </div>
            </div>
          </div>

          {/* Biblioteca de 10 aperturas */}
          <div className="rounded-xl border border-[#E3E5E9] bg-white p-4">
            <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#292D35]">
              <Sparkles className="h-3.5 w-3.5 text-[#C5A572]" />
              Colección de 10 Aperturas
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {OPENING_COLLECTION.map((item) => {
                const active = selectedOpening === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectOpening(item.id)}
                    className={`flex items-center gap-3 rounded-lg border p-2.5 text-left transition ${
                      active
                        ? 'border-[#202227] bg-[#F8F9FB] ring-1 ring-[#C5A572]'
                        : 'border-[#E3E5E9] bg-white hover:border-[#C5A572]'
                    }`}
                  >
                    <span
                      className="h-10 w-10 shrink-0 rounded-md border border-black/10"
                      style={{ background: item.swatchStyle }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#292D35]">
                        {item.number} · {item.label}
                      </p>
                      <p className="truncate text-[11px] text-[#666B75]">{item.tagline}</p>
                    </div>
                    <Play className="h-3.5 w-3.5 shrink-0 text-[#9B7A47]" />
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Vista previa con el componente real de invitación */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E3E5E9] bg-white px-4 py-3">
            <div>
              <p className="text-xs font-bold text-[#292D35]">
                {activeOpeningMeta.number} · {activeOpeningMeta.label}
              </p>
              <p className="text-xs text-[#666B75]">{activeOpeningMeta.description}</p>
            </div>
            <span className="rounded-md border border-[#E3E5E9] bg-[#F8F9FB] px-2.5 py-1 text-[11px] font-semibold text-[#666B75]">
              {activeOpeningMeta.techLabel}
            </span>
          </div>

          <div
            className="relative min-h-[640px] overflow-hidden rounded-2xl border border-[#E3E5E9] shadow-sm"
            style={{ backgroundColor: effectiveConfig.theme.backgroundColor }}
          >
            <MotionPreferencesProvider overrideReducedMotion={lightMode}>
              <UniversalInvitationRenderer
                key={`${selectedSlug}-${selectedOpening}-${paletteId}-${replayKey}-${lightMode}`}
                config={effectiveConfig}
                signedUrls={{}}
                slug={selectedSlug}
                demoRsvpScope={`openings-lab:${selectedSlug}`}
                forceShowIntro={showOverlay}
                onIntroDismissed={() => setShowOverlay(false)}
                viewportMode="desktop"
              />
            </MotionPreferencesProvider>
          </div>
        </section>
      </div>
    </div>
  );
}
