import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/features/auth/AuthContext';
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

export function EventCreatePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [categoryGroup, setCategoryGroup] = useState<StyleCategoryGroup>('baby_shower');
  const [selectedPresetId, setSelectedPresetId] = useState<StylePresetId>('sweet_bloom');
  const selectedPreset = UNIVERSAL_STYLE_PRESETS[selectedPresetId];
  const selectedTemplate: TemplateId = selectedPreset.baseTemplateId;

  const createMutation = useMutation({
    mutationFn: ({
      values,
      theme,
      modules,
    }: {
      values: EventFormValues;
      theme: ThemeConfig;
      modules: EnabledModules;
    }) => {
      if (!user) throw new Error('Usuario no autenticado.');
      return createEvent(user.id, values, theme, modules, selectedTemplate, selectedPresetId);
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
          Crear Nuevo Evento
        </h1>
        <p className="text-xs text-graphite-muted">
          1. Elige la categoría · 2. Elige la plantilla inicial · 3. Personaliza todo en el Editor Visual.
        </p>
      </div>

      <Card className="mb-6 space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emeraldDeep">
            1. Categoría y Plantilla Comercial Inicial
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(['baby_shower', 'graduation', 'corporate', 'wedding_xv'] as const).map((group) => (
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

      <Card className="p-6 sm:p-8">
        <EventForm
          submitLabel="Crear y Abrir en Editor Visual"
          isSubmitting={createMutation.isPending}
          onSubmit={async (values, theme, modules) => {
            await createMutation.mutateAsync({ values, theme, modules });
          }}
        />
      </Card>
    </AdminLayout>
  );
}
