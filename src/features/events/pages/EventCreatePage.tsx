import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/features/auth/AuthContext';
import { createEvent } from '@/features/events/api/eventsApi';
import { EventForm } from '@/features/events/components/EventForm';
import type { EnabledModules, EventFormValues, ThemeConfig } from '@/types/event.types';

export function EventCreatePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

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
      return createEvent(user.id, values, theme, modules);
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
          Se generará un UUID único, aislamiento por propietario mediante RLS y configuración independiente.
        </p>
      </div>

      <Card className="p-6 sm:p-8">
        <EventForm
          submitLabel="Crear Evento en Base de Datos"
          isSubmitting={createMutation.isPending}
          onSubmit={async (values, theme, modules) => {
            await createMutation.mutateAsync({ values, theme, modules });
          }}
        />
      </Card>
    </AdminLayout>
  );
}
