import { Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { resolveRsvpPolicy } from '@/features/editor/rsvpPolicy';
import type { InvitationConfig } from '@/types/template.types';

interface AssistantAndRsvpEditorProps {
  config: InvitationConfig;
  onChange: (next: InvitationConfig) => void;
}

export function AssistantAndRsvpEditor({ config, onChange }: AssistantAndRsvpEditorProps) {
  const guestRsvp = {
    mode: config.guestRsvp?.mode ?? ('advanced' as const),
    allowCompanions: config.guestRsvp?.allowCompanions ?? true,
    requireCompanionNames: config.guestRsvp?.requireCompanionNames ?? true,
    maxPeoplePerRsvp: config.guestRsvp?.maxPeoplePerRsvp ?? null,
    plannedCapacity: config.guestRsvp?.plannedCapacity ?? null,
    thankYouMessage: config.guestRsvp?.thankYouMessage ?? 'Gracias por responder. Nos alegra saber de ti.',
  };
  const rsvpPolicy = resolveRsvpPolicy(guestRsvp);
  const rsvpFields = config.rsvpFields ?? {
    allergies: true,
    dietaryRestrictions: true,
    specialMenu: true,
    accessibilityNeeds: true,
    observations: true,
  };

  const assistant = config.assistant ?? {
    enabled: true,
    title: 'Asistente del Evento',
    welcomeMessage: '¡Hola! Selecciona una consulta rápida para ver la información oficial del evento.',
    customFaqs: [],
  };

  const navigation = config.navigation ?? {
    enabled: true,
    stage: 'during' as const,
    modules: {
      photos: true,
      camera: true,
      games: true,
      messages: true,
      voice: false,
      table: true,
      dj: false,
    },
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-2xl border border-[#E3E5E9] bg-[#FAF7F2]/70 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#202227]">
              Confirmación de asistencia (RSVP)
            </h4>
            <p className="mt-0.5 text-[11px] text-[#545963]">
              El modo sencillo recibe respuestas desde el enlace público sin crear listas previas.
            </p>
          </div>
          {guestRsvp.mode === 'simple' && (
            <span className="rounded-full border border-[#C5A572]/60 bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#7D5E30]">
              {rsvpPolicy.summaryLabel}
            </span>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#202227]">
          <input
            type="checkbox"
            checked={guestRsvp.mode === 'simple'}
            onChange={(e) =>
              onChange({
                ...config,
                guestRsvp: { ...guestRsvp, mode: e.target.checked ? 'simple' : 'advanced' },
              })
            }
            className="h-4 w-4 accent-[#202227]"
          />
          Confirmación sencilla desde la invitación
        </label>

        {guestRsvp.mode === 'simple' && (
          <div className="space-y-3.5 border-t border-[#E3E5E9] pt-3.5 transition-all duration-200">
            {/* 1. Permitir acompañantes */}
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#292D35]">
              <input
                type="checkbox"
                checked={guestRsvp.allowCompanions}
                onChange={(e) =>
                  onChange({
                    ...config,
                    guestRsvp: { ...guestRsvp, allowCompanions: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#202227]"
              />
              Permitir acompañantes
            </label>

            {/* 2 y 3. Opciones condicionales cuando acompañantes están habilitados */}
            {guestRsvp.allowCompanions && (
              <div className="space-y-3 rounded-xl border border-[#E3E5E9] bg-white p-3.5 transition-all duration-200">
                <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#292D35]">
                  <input
                    type="checkbox"
                    checked={guestRsvp.requireCompanionNames}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        guestRsvp: { ...guestRsvp, requireCompanionNames: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-[#202227]"
                  />
                  Solicitar nombres de acompañantes
                </label>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="rsvp-max-people-input"
                      className="text-[11px] font-bold uppercase tracking-wider text-[#292D35]"
                    >
                      Cupo máximo por confirmación (opcional)
                    </label>
                    <span className="text-[11px] font-semibold text-[#7D5E30]">
                      {guestRsvp.maxPeoplePerRsvp === null ? 'Cupo flexible' : `Máx. ${guestRsvp.maxPeoplePerRsvp} ${guestRsvp.maxPeoplePerRsvp === 1 ? 'persona' : 'personas'}`}
                    </span>
                  </div>
                  <input
                    id="rsvp-max-people-input"
                    type="number"
                    min={1}
                    max={9}
                    step={1}
                    placeholder="Vacío = Cupo flexible"
                    value={guestRsvp.maxPeoplePerRsvp ?? ''}
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      if (!raw) {
                        onChange({
                          ...config,
                          guestRsvp: { ...guestRsvp, maxPeoplePerRsvp: null },
                        });
                        return;
                      }
                      const parsed = Number(raw);
                      if (!Number.isInteger(parsed) || parsed < 1) return;
                      onChange({
                        ...config,
                        guestRsvp: { ...guestRsvp, maxPeoplePerRsvp: Math.min(9, parsed) },
                      });
                    }}
                    className="w-full rounded-xl border border-[#D4D7DD] bg-white px-3 py-2 text-sm font-medium text-[#292D35] placeholder:text-[#8A8F99] focus:border-[#C5A572] focus:outline-none focus:ring-2 focus:ring-[#C5A572]/35"
                  />
                  <p className="text-[11px] text-[#545963]">
                    {guestRsvp.maxPeoplePerRsvp === null
                      ? 'Cupo flexible: el invitado puede agregar acompañantes libremente según su necesidad.'
                      : guestRsvp.maxPeoplePerRsvp === 1
                        ? 'Solo podrá confirmar el invitado principal (0 acompañantes).'
                        : `Incluye al titular + hasta ${guestRsvp.maxPeoplePerRsvp - 1} ${guestRsvp.maxPeoplePerRsvp - 1 === 1 ? 'acompañante' : 'acompañantes'}. Puede confirmar menos personas.`}
                  </p>
                </div>
              </div>
            )}

            {/* Aforo general del evento (campo independiente conservado por compatibilidad) */}
            <Input
              label="Aforo general del evento (opcional)"
              type="number"
              min={1}
              max={10000}
              step={1}
              value={guestRsvp.plannedCapacity ?? ''}
              hint="Total de lugares previstos para toda la celebración (independiente del cupo por invitación)."
              onChange={(e) => {
                const raw = e.target.value.trim();
                if (!raw) {
                  onChange({ ...config, guestRsvp: { ...guestRsvp, plannedCapacity: null } });
                  return;
                }
                const parsed = Number(raw);
                if (!Number.isInteger(parsed) || parsed < 1) return;
                onChange({
                  ...config,
                  guestRsvp: { ...guestRsvp, plannedCapacity: Math.min(10000, parsed) },
                });
              }}
            />

            <Input
              label="Mensaje después de responder"
              value={guestRsvp.thankYouMessage}
              onChange={(e) =>
                onChange({
                  ...config,
                  guestRsvp: { ...guestRsvp, thankYouMessage: e.target.value },
                })
              }
              maxLength={240}
            />
          </div>
        )}
      </div>
      {/* 1. Navegación móvil integrada */}
      <div className="rounded-2xl border border-champagne/30 bg-ivory-soft p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-emeraldDeep">
              Barra Inferior de la Invitación
            </h4>
            <p className="text-[11px] text-graphite-muted">
              Muestra accesos rápidos en móvil cuando Aurevia Social o Aurevia Play están habilitados.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-emeraldDeep">
            <input
              type="checkbox"
              checked={navigation.enabled}
              onChange={(e) =>
                onChange({ ...config, navigation: { ...navigation, enabled: e.target.checked } })
              }
            />
            Activa
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-semibold text-graphite">
              Etapa actual del evento
            </label>
            <select
              value={navigation.stage}
              onChange={(e) =>
                onChange({
                  ...config,
                  navigation: {
                    ...navigation,
                    stage: e.target.value as 'before' | 'during' | 'after',
                  },
                })
              }
              className="mt-1 w-full rounded-xl border border-champagne/40 bg-white px-3 py-2 text-xs"
            >
              <option value="before">Antes del evento (prioriza RSVP)</option>
              <option value="during">Durante la celebración</option>
              <option value="after">Después del evento</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex w-full items-center gap-2 rounded-xl border border-champagne/25 bg-white px-3 py-2 text-xs">
              <input
                type="checkbox"
                checked={navigation.modules.table}
                onChange={(e) =>
                  onChange({
                    ...config,
                    navigation: {
                      ...navigation,
                      modules: { ...navigation.modules, table: e.target.checked },
                    },
                  })
                }
              />
              <span>Mostrar botón Consulta de Mesa</span>
            </label>
          </div>
        </div>
      </div>

      {/* 2. Campos protegidos de RSVP */}
      <div className="rounded-2xl border border-champagne/30 bg-ivory-soft p-4 space-y-3">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-emeraldDeep">
            Campos Opcionales de RSVP (Privados)
          </h4>
          <p className="text-[11px] text-graphite-muted">
            Activa los campos que el invitado puede reportar al confirmar. Nunca se muestran en pantallas públicas.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(
            [
              ['allergies', 'Alergias'],
              ['dietaryRestrictions', 'Restricciones alimentarias'],
              ['specialMenu', 'Menú especial'],
              ['accessibilityNeeds', 'Accesibilidad'],
              ['observations', 'Observaciones'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 rounded-xl border border-champagne/25 bg-white px-3 py-2 text-xs">
              <input
                type="checkbox"
                checked={rsvpFields[key]}
                onChange={(e) =>
                  onChange({
                    ...config,
                    rsvpFields: { ...rsvpFields, [key]: e.target.checked },
                  })
                }
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* 3. Asistente sin IA */}
      <div className="rounded-2xl border border-champagne/30 bg-ivory-soft p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-emeraldDeep">
              Asistente de Invitados (Sin IA)
            </h4>
            <p className="text-[11px] text-graphite-muted">
              Usa los datos reales del evento y permite añadir preguntas frecuentes personalizadas.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-emeraldDeep">
            <input
              type="checkbox"
              checked={assistant.enabled}
              onChange={(e) =>
                onChange({ ...config, assistant: { ...assistant, enabled: e.target.checked } })
              }
            />
            Visible
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Título del asistente"
            value={assistant.title}
            onChange={(e) =>
              onChange({ ...config, assistant: { ...assistant, title: e.target.value } })
            }
          />
          <Input
            label="Mensaje de bienvenida"
            value={assistant.welcomeMessage}
            onChange={(e) =>
              onChange({ ...config, assistant: { ...assistant, welcomeMessage: e.target.value } })
            }
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-graphite">
              Preguntas personalizadas ({assistant.customFaqs.length})
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...config,
                  assistant: {
                    ...assistant,
                    customFaqs: [
                      ...assistant.customFaqs,
                      {
                        id: `faq-${Date.now()}`,
                        label: 'Parqueadero',
                        question: '¿Hay parqueadero disponible?',
                        answer: '',
                      },
                    ],
                  },
                })
              }
              className="inline-flex items-center gap-1 rounded-full bg-emeraldDeep px-3 py-1 text-[11px] font-semibold text-ivory"
            >
              <Plus className="h-3 w-3" />
              Agregar pregunta
            </button>
          </div>

          {assistant.customFaqs.map((faq, idx) => (
            <div key={faq.id} className="grid gap-2 rounded-xl border border-champagne/25 bg-white p-3 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <input
                  type="text"
                  value={faq.label}
                  onChange={(e) => {
                    const copy = [...assistant.customFaqs];
                    copy[idx] = { ...faq, label: e.target.value };
                    onChange({ ...config, assistant: { ...assistant, customFaqs: copy } });
                  }}
                  placeholder="Etiqueta botón"
                  className="w-full rounded-lg border border-graphite/15 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="sm:col-span-4">
                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) => {
                    const copy = [...assistant.customFaqs];
                    copy[idx] = { ...faq, question: e.target.value };
                    onChange({ ...config, assistant: { ...assistant, customFaqs: copy } });
                  }}
                  placeholder="Pregunta visible"
                  className="w-full rounded-lg border border-graphite/15 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="flex gap-2 sm:col-span-5">
                <input
                  type="text"
                  value={faq.answer}
                  onChange={(e) => {
                    const copy = [...assistant.customFaqs];
                    copy[idx] = { ...faq, answer: e.target.value };
                    onChange({ ...config, assistant: { ...assistant, customFaqs: copy } });
                  }}
                  placeholder="Respuesta oficial"
                  className="w-full rounded-lg border border-graphite/15 px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...config,
                      assistant: {
                        ...assistant,
                        customFaqs: assistant.customFaqs.filter((_, i) => i !== idx),
                      },
                    })
                  }
                  className="rounded-lg p-1.5 text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
