import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/features/auth/AuthContext';
import { formatCop } from '@/features/commercial/api/commercialApi';
import { RESTRUCTURED_PLANS, type PlanCode } from '@/features/commercial/commercialCatalog';
import { createEvent } from '@/features/events/api/eventsApi';
import { EventForm } from '@/features/events/components/EventForm';
import {
  getPresetsByCategory,
  STYLE_CATEGORY_LABELS,
  UNIVERSAL_STYLE_PRESETS,
  type StyleCategoryGroup,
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
  const [categoryGroup, setCategoryGroup] = useState<StyleCategoryGroup>('wedding_xv');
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

  const presets = getPresetsByCategory(categoryGroup);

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
          {(['essential', 'memories', 'experience', 'signature'] as PlanCode[]).map((code) => {
            const plan = RESTRUCTURED_PLANS[code];
            const active = selectedPlan === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => handleSelectPlan(code)}
                className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-emeraldDeep bg-emeraldDeep text-ivory shadow-md'
                    : 'border-champagne/35 bg-ivory-soft text-graphite hover:border-champagne'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider ${
                        active ? 'text-champagne' : 'text-champagne-dark'
                      }`}
                    >
                      Plan {plan.displayName}
                    </span>
                    {active && <Check className="h-4 w-4 text-champagne" />}
                  </div>
                  <p className="mt-2 font-serif text-2xl font-bold">
                    {formatCop(plan.priceCop)}
                  </p>
                  <p
                    className={`mt-1 text-[11px] leading-snug ${
                      active ? 'text-ivory/80' : 'text-graphite-muted'
                    }`}
                  >
                    Hasta {plan.maxGuests} invitados · {plan.tagline}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Interruptores oficiales editables por el administrador */}
        <div className="border-t border-champagne/25 pt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emeraldDeep">
              Módulos autorizados para este evento
            </p>
            <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
              Aurevia Invite + RSVP base incluidos
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                {
                  id: 'guest' as const,
                  label: 'Aurevia Guest',
                  desc: 'Asignación de mesas y Check-in con código QR',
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
            {(['wedding_xv', 'baby_shower', 'graduation', 'corporate'] as const).map((group) => (
              <button
                key={group}
                type="button"
                onClick={() => {
                  setCategoryGroup(group);
                  const first = getPresetsByCategory(group)[0];
                  if (first) setSelectedPresetId(first.id);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  categoryGroup === group
                    ? 'bg-emeraldDeep text-ivory'
                    : 'border border-champagne/35 bg-ivory-soft text-emeraldDeep hover:border-champagne'
                }`}
              >
                {STYLE_CATEGORY_LABELS[group]}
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
                className={`rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-champagne bg-champagne-light/40 ring-2 ring-champagne/30'
                    : 'border-champagne/30 bg-ivory-soft hover:border-champagne'
                }`}
              >
                <div className="mb-2 flex gap-1.5">
                  <span
                    className="h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: preset.theme.backgroundColor }}
                  />
                  <span
                    className="h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: preset.theme.primaryColor }}
                  />
                  <span
                    className="h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: preset.theme.accentColor }}
                  />
                </div>
                <p className="text-sm font-bold text-emeraldDeep">{preset.name}</p>
                <p className="text-[11px] font-semibold text-champagne-dark">{preset.occasionHint}</p>
                <p className="mt-1 text-xs text-graphite-muted">{preset.subtitle}</p>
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
