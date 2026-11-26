import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/features/auth/AuthContext';
import { createEvent } from '@/features/events/api/eventsApi';
import { EventForm } from '@/features/events/components/EventForm';
import type { EnabledModules, EventFormValues, ThemeConfig } from '@/types/event.types';
import { TEMPLATE_PRESETS, type TemplateId } from '@/types/template.types';

export function EventCreatePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>('luxury_classic');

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
      return createEvent(user.id, values, theme, modules, selectedTemplate);
    },
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      navigate(`/admin/events/${created.id}`, { replace: true });
    },
  });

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
          Elige una plantilla inicial y personaliza cada detalle en el Editor Visual.
        </p>
      </div>

      <Card className="mb-6 p-6">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-emeraldDeep">
          1. Plantilla Comercial Inicial
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {(['luxury_classic', 'royal_emerald', 'golden_night'] as const).map((tid) => {
            const preset = TEMPLATE_PRESETS[tid];
            const active = selectedTemplate === tid;
            return (
              <button
                key={tid}
                type="button"
                onClick={() => setSelectedTemplate(tid)}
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
                <p className="text-[11px] font-semibold text-champagne-dark">{preset.occasion}</p>
                <p className="mt-1 text-xs text-graphite-muted">{preset.description}</p>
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
