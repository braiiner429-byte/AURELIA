import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/features/auth/AuthContext';
import {
  formatPlanPriceLabel,
  PUBLIC_PLAN_CODES,
  RESTRUCTURED_PLANS,
  type PlanCode,
} from '@/features/commercial/commercialCatalog';
import { createEvent } from '@/features/events/api/eventsApi';
import { EventForm } from '@/features/events/components/EventForm';
import {
  COLLECTION_CATEGORY_LABELS,
  getCollectionsByCategory,
  UNIVERSAL_STYLE_PRESETS,
  type CollectionCategory,
  type StylePresetId,
} from '@/lib/stylePresets';
import type { EnabledModules, EventFormValues, ThemeConfig } from '@/types/event.types';
import { type TemplateId } from '@/types/template.types';

export function buildModulesFromPlan(planCode: PlanCode): EnabledModules {
  const p = RESTRUCTURED_PLANS[planCode].permissions;
  return {
    rsvp: p.rsvp,
    tables: p.tables,
    gallery: p.liveGallery,
    guestbook: p.guestbook,
    games: p.games,
    big_screen: p.bigScreen,
  };
}

export function EventCreatePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Paso 1: Plan comercial contratado + personalización de módulos oficiales
  // Por defecto inicia en "Invita" (essential) con Aurevia Social y Aurevia Play desactivados.
  const [selectedPlan, setSelectedPlan] = useState<PlanCode>('essential');
  const [selectedModules, setSelectedModules] = useState<EnabledModules>(() =>
    buildModulesFromPlan('essential'),
  );

  // Paso 2: Categoría y plantilla inicial
  const [category, setCategory] = useState<CollectionCategory>('wedding');
  const [selectedPresetId, setSelectedPresetId] = useState<StylePresetId>('romantic_ivory');
  const selectedPreset = UNIVERSAL_STYLE_PRESETS[selectedPresetId];
  const selectedTemplate: TemplateId = selectedPreset.baseTemplateId;

  const handleSelectPlan = (code: PlanCode) => {
    setSelectedPlan(code);
    setSelectedModules(buildModulesFromPlan(code));
  };

  const toggleOfficialModule = (moduleId: 'guest' | 'social' | 'play' | 'live', checked: boolean) => {
    setSelectedModules((prev) => {
      if (moduleId === 'guest') {
        // El RSVP sencillo es base de todos los planes; el control Guest solo activa gestión avanzada.
        return { ...prev, rsvp: true, tables: checked };
      }
      if (moduleId === 'social') {
        return { ...prev, gallery: checked, guestbook: checked };
      }
      if (moduleId === 'play') {
        return { ...prev, games: checked };
      }
      return { ...prev, big_screen: checked };
    });
  };

  const createMutation = useMutation({
    mutationFn: ({
      values,
      theme,
    }: {
      values: EventFormValues;
      theme: ThemeConfig;
    }) => {
      if (!user) throw new Error('Usuario no autenticado.');
      return createEvent(
        user.id,
        values,
        theme,
        selectedModules,
        selectedTemplate,
        selectedPresetId,
      );
    },
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      navigate(`/admin/events/${created.id}`, { replace: true });
    },
  });

  const presets = getCollectionsByCategory(category);

  return (
    <AdminLayout>
      <div className="mb-5">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emeraldDeep hover:text-champagne-dark"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver al Dashboard
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-bold text-emeraldDeep">
          Crear Nueva Celebración
        </h1>
        <p className="text-xs text-graphite-muted">
          1. Seleccionar plan y personalizar servicios · 2. Elegir estilo inicial · 3. Datos base del evento.
        </p>
      </div>

      {/* PASO 1: SELECCIONAR PLAN Y PERSONALIZAR SERVICIOS */}
      <Card className="mb-6 space-y-5 p-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-champagne-dark">
            Paso 1 · Configuración Comercial del Evento
          </p>
          <h2 className="mt-0.5 font-serif text-2xl font-bold text-emeraldDeep">
            Seleccionar plan y personalizar servicios
          </h2>
          <p className="mt-1 text-xs text-graphite-muted">
            El plan contratado define los servicios iniciales. Como administrador puedes añadir o retirar módulos antes o después de crear el evento.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PUBLIC_PLAN_CODES.map((code) => {
            const plan = RESTRUCTURED_PLANS[code];
            const active = selectedPlan === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => handleSelectPlan(code)}
                className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-[#B99A65] bg-[#EDE2D2]/85 text-[#342D27] shadow-sm ring-1 ring-[#B99A65]/45'
                    : 'border-[#E5D8C5] bg-[#FAF7F2] text-[#68574A] hover:border-[#B99A65]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#876637]">
                      Plan {plan.displayName}
                    </span>
                    {active && <Check className="h-4 w-4 text-[#876637]" />}
                  </div>
                  <p
                    className={`mt-2 font-serif font-bold text-[#342D27] ${
                      plan.pricePending ? 'text-base italic' : 'text-2xl'
                    }`}
                  >
                    {formatPlanPriceLabel(plan)}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-[#716457]">
                    Hasta {plan.maxGuests} invitados · {plan.tagline}
                  </p>
                  {plan.permissions.film && (
                    <span className="mt-2 inline-block rounded-full border border-[#B99A65]/60 bg-[#FFFDFA] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#876637]">
                      Incluye Aurevia Film (postevento)
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Interruptores oficiales editables por el administrador */}
        <div className="border-t border-[#E5D8C5] pt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#68574A]">
              Módulos autorizados para este evento
            </p>
            <span className="rounded-full border border-[#D9C8B3] bg-[#EDE2D2]/70 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#68574A]">
              Invitación digital y confirmación sencilla incluidas
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                {
                  id: 'guest' as const,
                  label: 'Aurevia Guest · avanzado',
                  desc: 'Gestión avanzada opcional: listas, mesas y acreditación.',
                  checked: selectedModules.tables,
                },
                {
                  id: 'social' as const,
                  label: 'Aurevia Social',
                  desc: 'Historias, muro, galería, cámara con marcos y dedicatorias',
                  checked: selectedModules.gallery,
                },
                {
                  id: 'play' as const,
                  label: 'Aurevia Play',
                  desc: 'Cuatro desafíos interactivos en tiempo real',
                  checked: selectedModules.games,
                },
                {
                  id: 'live' as const,
                  label: 'Aurevia Live',
                  desc: 'Pantalla gigante 16:9 y centro audiovisual',
                  checked: selectedModules.big_screen,
                },
              ]
            ).map((mod) => (
              <label
                key={mod.id}
                className={`flex cursor-pointer items-start justify-between gap-2.5 rounded-2xl border p-3.5 transition ${
                  mod.checked
                    ? 'border-emeraldDeep/40 bg-white shadow-sm'
                    : 'border-champagne/30 bg-ivory-soft opacity-85 hover:opacity-100'
                }`}
              >
                <div>
                  <span className="block text-xs font-bold text-emeraldDeep">{mod.label}</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-graphite-muted">
                    {mod.desc}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={mod.checked}
                  onChange={(e) => toggleOfficialModule(mod.id, e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-emeraldDeep"
                />
              </label>
            ))}
          </div>
        </div>
      </Card>

      {/* PASO 2: CATEGORÍA Y ESTILO INICIAL */}
      <Card className="mb-6 space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emeraldDeep">
            Paso 2 · Categoría y Estilo Visual Inicial
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                'wedding',
                'quinceanera',
                'birthday',
                'baby_shower',
                'graduation',
                'corporate',
              ] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  const first = getCollectionsByCategory(cat)[0];
                  if (first) setSelectedPresetId(first.id);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  category === cat
                    ? 'border border-[#B99A65] bg-[#EDE2D2] text-[#342D27] shadow-sm'
                    : 'border border-[#E5D8C5] bg-[#FFFDFA] text-[#68574A] hover:border-[#B99A65]'
                }`}
              >
                {COLLECTION_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {presets.map((preset) => {
            const active = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedPresetId(preset.id)}
                className={`overflow-hidden rounded-2xl border text-left transition ${
                  active
                    ? 'border-[#B99A65] bg-[#FAF7F2] ring-2 ring-[#B99A65]/30'
                    : 'border-[#E5D8C5] bg-[#FFFDFA] hover:border-[#B99A65]'
                }`}
              >
                <div
                  className="relative h-28 w-full overflow-hidden border-b border-[#E5D8C5]/70"
                  style={{ backgroundColor: preset.theme.backgroundColor }}
                >
                  <img
                    src={preset.previewPhotoUrl}
                    alt={preset.name}
                    className="h-full w-full object-cover opacity-90"
                    loading="lazy"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(180deg, transparent 20%, ${preset.theme.backgroundColor}E6 100%)`,
                    }}
                  />
                  <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2">
                    <div className="flex gap-1">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white/80 shadow-sm"
                        style={{ backgroundColor: preset.theme.backgroundColor }}
                      />
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white/80 shadow-sm"
                        style={{ backgroundColor: preset.theme.secondaryColor }}
                      />
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white/80 shadow-sm"
                        style={{ backgroundColor: preset.theme.primaryColor }}
                      />
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white/80 shadow-sm"
                        style={{ backgroundColor: preset.theme.accentColor }}
                      />
                    </div>
                    <span className="rounded-full bg-[#FFFDFA]/90 px-2 py-0.5 text-[10px] font-medium text-[#68574A]">
                      {preset.theme.fontHeading}
                    </span>
                  </div>
                </div>
                <div className="p-3.5">
                  <p className="text-sm font-bold text-[#342D27]">{preset.name}</p>
                  <p className="text-[11px] font-semibold text-[#876637]">{preset.occasionHint}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-[#716457]">{preset.subtitle}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {preset.styleTags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[#E5D8C5] bg-[#FAF7F2] px-2 py-0.5 text-[10px] font-medium text-[#68574A]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* PASO 3: DATOS BASE */}
      <Card className="p-6 sm:p-8">
        <EventForm
          hideModulesSection
          initialModules={selectedModules}
          submitLabel="Crear Celebración y Abrir Studio"
          isSubmitting={createMutation.isPending}
          onSubmit={async (values, theme) => {
            await createMutation.mutateAsync({ values, theme });
          }}
        />
      </Card>
    </AdminLayout>
  );
}
