import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Baby,
  Building2,
  GraduationCap,
  Monitor,
  Play,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import {
  NEW_CATEGORY_SHOWCASE_ITEMS,
  type NewCategoryShowcaseItem,
} from '@/features/templates/data/newCategoryTemplates';
import { STYLE_CATEGORY_LABELS, type StyleCategoryGroup } from '@/lib/stylePresets';
import { buildAureviaWhatsAppUrl } from '@/lib/brandConfig';

type ShowroomFilter = 'all' | Exclude<StyleCategoryGroup, 'wedding_xv'>;

export function NewCategoriesShowroomPage({
  defaultCategory = 'all',
}: {
  defaultCategory?: ShowroomFilter;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const styleParam = searchParams.get('style');

  const [categoryFilter, setCategoryFilter] = useState<ShowroomFilter>(defaultCategory);
  const [viewportMode, setViewportMode] = useState<'mobile' | 'desktop'>('mobile');
  const [forceShowIntro, setForceShowIntro] = useState(false);

  const filteredItems = useMemo(() => {
    if (categoryFilter === 'all') return NEW_CATEGORY_SHOWCASE_ITEMS;
    return NEW_CATEGORY_SHOWCASE_ITEMS.filter((i) => i.categoryGroup === categoryFilter);
  }, [categoryFilter]);

  const activeItem: NewCategoryShowcaseItem = useMemo(() => {
    if (styleParam) {
      const match = NEW_CATEGORY_SHOWCASE_ITEMS.find((i) => i.presetId === styleParam);
      if (match) return match;
    }
    return filteredItems[0] ?? NEW_CATEGORY_SHOWCASE_ITEMS[0];
  }, [styleParam, filteredItems]);

  const selectItem = (item: NewCategoryShowcaseItem) => {
    setSearchParams({ style: item.presetId });
    setForceShowIntro(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#202320]">
      <header className="sticky top-0 z-40 border-b border-[#EDE5D8] bg-[#FAF8F3]/95 px-5 py-3.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to="/" aria-label="Inicio">
              <AureviaLogo variant="dark" size="sm" />
            </Link>
            <span className="hidden rounded-full border border-[#B99A61]/40 bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#826735] sm:inline-flex">
              Showroom Local · Nuevas Categorías
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/experiencias"
              className="inline-flex items-center gap-1 rounded-full border border-[#193B32]/20 px-3.5 py-1.5 text-xs font-semibold text-[#193B32] hover:bg-[#EDE5D8]/60"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Experiencias
            </Link>
            <Link
              to="/admin/events/new"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#193B32] px-4 py-1.5 text-xs font-semibold text-[#FAF8F3] hover:bg-[#235044]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#B99A61]" />
              Usar en Aurevia Studio
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8">
        {/* Encabezado y pestañas de categoría */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EDE5D8] pb-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#826735]">
              9 Plantillas Nuevas · Movidas & Editables
            </p>
            <h1 className="mt-1 font-serif text-3xl font-semibold text-[#193B32] sm:text-4xl">
              {categoryFilter === 'all'
                ? 'Baby Shower, Graduaciones y Corporativos'
                : STYLE_CATEGORY_LABELS[categoryFilter]}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: 'Todas (9)', icon: Sparkles },
                { id: 'baby_shower', label: 'Baby Shower (3)', icon: Baby },
                { id: 'graduation', label: 'Graduaciones (3)', icon: GraduationCap },
                { id: 'corporate', label: 'Corporativos (3)', icon: Building2 },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(tab.id);
                    const first =
                      tab.id === 'all'
                        ? NEW_CATEGORY_SHOWCASE_ITEMS[0]
                        : NEW_CATEGORY_SHOWCASE_ITEMS.find((i) => i.categoryGroup === tab.id);
                    if (first) selectItem(first);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#193B32] text-[#FAF8F3] shadow-sm'
                      : 'border border-[#EDE5D8] bg-white text-[#193B32] hover:border-[#B99A61]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Catálogo izquierda + Vista previa en vivo derecha */}
        <div className="mt-7 grid gap-7 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            {filteredItems.map((item) => {
              const selected = item.presetId === activeItem.presetId;
              const { theme } = item.config;
              return (
                <button
                  key={item.presetId}
                  type="button"
                  onClick={() => selectItem(item)}
                  className={`flex w-full items-start gap-3.5 rounded-3xl border p-4 text-left transition ${
                    selected
                      ? 'border-[#193B32] bg-white shadow-md ring-2 ring-[#B99A61]/35'
                      : 'border-[#EDE5D8] bg-white/80 hover:border-[#B99A61]'
                  }`}
                >
                  <img
                    src={item.coverUrl}
                    alt={item.demoTitle}
                    className="h-20 w-16 shrink-0 rounded-2xl object-cover shadow-sm"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#826735]">
                        {item.categoryLabel}
                      </span>
                      <div className="flex gap-1">
                        <span
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ backgroundColor: theme.backgroundColor }}
                        />
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: theme.primaryColor }}
                        />
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: theme.accentColor }}
                        />
                      </div>
                    </div>
                    <h2 className="font-serif text-xl font-bold text-[#193B32]">
                      {item.demoTitle}
                    </h2>
                    <p className="text-xs leading-relaxed text-[#585E58]">{item.tagline}</p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {item.compatibleModules.slice(0, 3).map((m) => (
                        <span
                          key={m}
                          className="rounded-full bg-[#FAF8F3] px-2 py-0.5 text-[10px] font-medium text-[#193B32]"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}

            <div className="rounded-3xl border border-[#EDE5D8] bg-[#193B32] p-5 text-[#FAF8F3]">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B99A61]">
                Cotización Comercial
              </p>
              <p className="mt-1 font-serif text-xl font-semibold">
                ¿Te gustó «{activeItem.demoTitle}»?
              </p>
              <p className="mt-1 text-xs text-[#EDE5D8]/85">
                Puedes crearla en minutos desde Aurevia Studio o solicitar asesoría directa.
              </p>
              <a
                href={buildAureviaWhatsAppUrl(
                  `Hola AUREVIA, me interesa la plantilla "${activeItem.demoTitle}" (${activeItem.categoryLabel}) para mi evento.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex rounded-full bg-[#B99A61] px-4 py-2 text-xs font-bold text-[#193B32] hover:bg-[#FAF8F3]"
              >
                Cotizar esta plantilla por WhatsApp
              </a>
            </div>
          </div>

          {/* Visor interactivo */}
          <div className="lg:col-span-7">
            <div className="sticky top-20 rounded-[2rem] border border-[#EDE5D8] bg-white p-4 shadow-luxury sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE5D8] pb-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#826735]">
                    Vista Previa Interactiva
                  </p>
                  <p className="font-serif text-lg font-bold text-[#193B32]">
                    {activeItem.demoTitle} · <span className="font-sans text-xs font-medium text-[#585E58]">{activeItem.presetId}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setForceShowIntro(true)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#EDE5D8] bg-[#FAF8F3] px-3 py-1.5 text-[11px] font-semibold text-[#193B32] hover:border-[#B99A61]"
                  >
                    <Play className="h-3 w-3 text-[#B99A61]" />
                    Ver apertura
                  </button>
                  <div className="flex rounded-full bg-[#EDE5D8]/70 p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewportMode('mobile')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                        viewportMode === 'mobile'
                          ? 'bg-[#193B32] text-white'
                          : 'text-[#585E58]'
                      }`}
                    >
                      <Smartphone className="h-3 w-3" />
                      Móvil
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewportMode('desktop')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                        viewportMode === 'desktop'
                          ? 'bg-[#193B32] text-white'
                          : 'text-[#585E58]'
                      }`}
                    >
                      <Monitor className="h-3 w-3" />
                      PC
                    </button>
                  </div>
                </div>
              </div>

              <div
                className={`mx-auto max-h-[78vh] overflow-y-auto rounded-[28px] border-4 border-[#202320] shadow-inner transition-all ${
                  viewportMode === 'mobile' ? 'max-w-[390px]' : 'w-full'
                }`}
              >
                <UniversalInvitationRenderer
                  key={activeItem.presetId}
                  config={activeItem.config}
                  signedUrls={{}}
                  viewportMode={viewportMode}
                  isDraftPreview={!forceShowIntro}
                  playVisibilitySource="demo"
                  playEnabledOverride={Boolean(activeItem.config.playV2?.enabled && !activeItem.config.playV2.standaloneMode)}
                  forceShowIntro={forceShowIntro}
                  onIntroDismissed={() => setForceShowIntro(false)}
                />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
