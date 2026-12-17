import { useState, type FormEvent } from 'react';
import {
  eventFormSchema,
  THEME_PRESETS,
  type EnabledModules,
  type EventFormValues,
  type ThemeConfig,
} from '@/types/event.types';
import { slugify } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ColombianDateTimePicker } from '@/features/editor/ColombianDateTimePicker';

export interface EventFormProps {
  initialValues?: Partial<EventFormValues>;
  initialTheme?: ThemeConfig;
  initialModules?: EnabledModules;
  hideModulesSection?: boolean;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: (
    values: EventFormValues,
    theme: ThemeConfig,
    modules: EnabledModules,
  ) => Promise<void>;
}

const DEFAULT_MODULES: EnabledModules = {
  rsvp: true,
  tables: true,
  gallery: false,
  guestbook: false,
  big_screen: false,
  games: false,
};

const MODULE_LABELS: Array<{ key: keyof EnabledModules; label: string; desc: string }> = [
  { key: 'rsvp', label: 'Confirmación RSVP', desc: 'Asistencia y cupos personalizados' },
  { key: 'tables', label: 'Gestión de Mesas', desc: 'Asignación y consulta de mesa' },
  {
    key: 'gallery',
    label: 'Aurevia Social (Opcional)',
    desc: 'Red social privada, gran galería, cámara y reacciones (desactivado por defecto)',
  },
  { key: 'guestbook', label: 'Dedicatorias en Social', desc: 'Libro editorial de mensajes' },
  { key: 'big_screen', label: 'Aurevia Live (16:9)', desc: 'Proyección audiovisual en tiempo real' },
  {
    key: 'games',
    label: 'Aurevia Play (Opcional)',
    desc: 'Cuatro desafíos interactivos en vivo (desactivado por defecto)',
  },
];

export function EventForm({
  initialValues,
  initialTheme = THEME_PRESETS.aurevia_emerald,
  initialModules = DEFAULT_MODULES,
  hideModulesSection = false,
  submitLabel,
  isSubmitting,
  onSubmit,
}: EventFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialValues?.subtitle ?? '');
  const [slug, setSlug] = useState(initialValues?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initialValues?.slug));
  const [eventType, setEventType] = useState<EventFormValues['event_type']>(
    initialValues?.event_type ?? 'wedding',
  );
  const [status, setStatus] = useState<EventFormValues['status']>(
    initialValues?.status ?? 'draft',
  );
  const [eventDate, setEventDate] = useState(() => initialValues?.event_date ?? '');
  const [timezone, setTimezone] = useState(initialValues?.timezone ?? 'America/Bogota');
  const [venueName, setVenueName] = useState(initialValues?.venue_name ?? '');
  const [venueAddress, setVenueAddress] = useState(initialValues?.venue_address ?? '');
  const [mapsUrl, setMapsUrl] = useState(initialValues?.maps_url ?? '');
  const [dressCode, setDressCode] = useState(initialValues?.dress_code ?? '');
  const [isTestData, setIsTestData] = useState(initialValues?.is_test_data ?? false);

  const [theme, setTheme] = useState<ThemeConfig>(initialTheme);
  const [modules, setModules] = useState<EnabledModules>(initialModules);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  function handleTitleChange(val: string) {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setFormError(null);

    const parsed = eventFormSchema.safeParse({
      title,
      subtitle,
      slug,
      event_type: eventType,
      status,
      event_date: eventDate || null,
      timezone,
      venue_name: venueName,
      venue_address: venueAddress,
      maps_url: mapsUrl,
      dress_code: dressCode,
      is_test_data: isTestData,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? 'form');
        nextErrors[key] = issue.message;
      });
      setErrors(nextErrors);
      return;
    }

    try {
      await onSubmit(parsed.data, theme, modules);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error al guardar el evento.');
    }
  }

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      {/* Información principal */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Título del Evento *"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Ej. Boda Sofía & Sebastián"
          error={errors.title}
        />
        <Input
          label="Subtítulo"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="Ej. Edición Luxury Jardín"
          error={errors.subtitle}
        />
        <Input
          label="Slug Único (URL) *"
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(slugify(e.target.value));
          }}
          placeholder="boda-sofia-sebastian"
          hint={`Enlace invitados: /e/${slug || 'tu-evento'}`}
          error={errors.slug}
        />

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
              Tipo de Evento
            </label>
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value as EventFormValues['event_type'])}
              className="w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3 py-2.5 text-sm text-graphite focus:border-champagne focus:outline-none"
            >
              <option value="wedding">Boda</option>
              <option value="quinceanera">XV Años</option>
              <option value="birthday_vip">Cumpleaños VIP</option>
              <option value="corporate">Corporativo</option>
              <option value="other">Otro</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
              Estado
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as EventFormValues['status'])}
              className="w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3 py-2.5 text-sm text-graphite focus:border-champagne focus:outline-none"
            >
              <option value="draft">Borrador (Privado)</option>
              <option value="published">Publicado</option>
              <option value="live">En Vivo</option>
              <option value="archived">Archivado</option>
            </select>
          </div>
        </div>
      </div>

      {/* Fecha y lugar */}
      <div className="grid gap-4 border-t border-champagne/25 pt-5 sm:grid-cols-2">
        <ColombianDateTimePicker
          label="Fecha y Hora"
          value={eventDate || null}
          timezone={timezone || 'America/Bogota'}
          onChange={(iso) => setEventDate(iso ?? '')}
        />
        <Input
          label="Zona Horaria"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          placeholder="America/Bogota"
        />
        <Input
          label="Nombre del Salón / Lugar"
          value={venueName}
          onChange={(e) => setVenueName(e.target.value)}
          placeholder="Hacienda San Gabriel"
        />
        <Input
          label="Dirección"
          value={venueAddress}
          onChange={(e) => setVenueAddress(e.target.value)}
          placeholder="Km 5 Vía Campestre"
        />
        <Input
          label="URL Google Maps / Waze"
          value={mapsUrl}
          onChange={(e) => setMapsUrl(e.target.value)}
          placeholder="https://maps.google.com/..."
          error={errors.maps_url}
        />
        <Input
          label="Código de Vestimenta"
          value={dressCode}
          onChange={(e) => setDressCode(e.target.value)}
          placeholder="Etiqueta Formal / Gala"
        />
      </div>

      {/* Tokens visuales */}
      <div className="space-y-3 border-t border-champagne/25 pt-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
          Identidad Visual y Paleta
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {(
            [
              { key: 'aurevia_emerald', title: 'Esmeralda & Oro' },
              { key: 'aurevia_champagne', title: 'Grafito & Champaña' },
              { key: 'aurevia_graphite', title: 'Editorial Clásico' },
            ] as const
          ).map((item) => {
            const preset = THEME_PRESETS[item.key];
            const selected = theme.preset === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTheme(preset)}
                className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                  selected
                    ? 'border-champagne bg-champagne-light/35 ring-2 ring-champagne/30'
                    : 'border-champagne/30 bg-ivory-soft hover:border-champagne'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-emeraldDeep">{item.title}</p>
                  <p className="text-[10px] text-graphite-muted">{preset.fontHeading}</p>
                </div>
                <div className="flex gap-1">
                  <span
                    className="h-4 w-4 rounded-full border border-black/10"
                    style={{ backgroundColor: preset.primaryColor }}
                  />
                  <span
                    className="h-4 w-4 rounded-full border border-black/10"
                    style={{ backgroundColor: preset.accentColor }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Módulos habilitados (oculto cuando ya se seleccionó Plan y Servicios en el paso superior) */}
      {!hideModulesSection && (
        <div className="space-y-3 border-t border-champagne/25 pt-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
            Módulos Habilitados para este Evento
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {MODULE_LABELS.map((mod) => (
              <label
                key={mod.key}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-champagne/30 bg-ivory-soft p-3 transition hover:border-champagne"
              >
                <input
                  type="checkbox"
                  checked={modules[mod.key]}
                  onChange={(e) =>
                    setModules((prev) => ({ ...prev, [mod.key]: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 accent-emeraldDeep"
                />
                <div>
                  <span className="block text-xs font-bold text-emeraldDeep">{mod.label}</span>
                  <span className="block text-[11px] text-graphite-muted">{mod.desc}</span>
                </div>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Etiqueta datos de prueba */}
      <label className="flex items-center gap-2.5 rounded-xl border border-amber-300/70 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
        <input
          type="checkbox"
          checked={isTestData}
          onChange={(e) => setIsTestData(e.target.checked)}
          className="h-4 w-4 accent-amber-700"
        />
        <span>Marcar explícitamente como evento de prueba (`is_test_data = true`)</span>
      </label>

      {formError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {formError}
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
