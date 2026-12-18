import { useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  Gamepad2,
  Gift,
  HelpCircle,
  Images,
  MapPin,
  MessageCircleHeart,
  Navigation,
  Shirt,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import type { InvitationConfig } from '@/types/template.types';

export type AssistantModuleTarget =
  | 'rsvp'
  | 'table'
  | 'photos'
  | 'camera'
  | 'games'
  | 'dj'
  | 'voice'
  | 'messages';

interface EventAssistantWidgetProps {
  config: InvitationConfig;
  playEnabled?: boolean;
  socialEnabled?: boolean;
  hasBottomNav?: boolean;
  onNavigateModule?: (target: AssistantModuleTarget) => void;
}

interface QuickReplyItem {
  id: string;
  label: string;
  question: string;
  answer: string;
  icon: typeof Clock;
  actionLabel?: string;
  actionUrl?: string;
  moduleTarget?: AssistantModuleTarget;
}

export function EventAssistantWidget({
  config,
  playEnabled,
  socialEnabled,
  hasBottomNav = false,
  onNavigateModule,
}: EventAssistantWidgetProps) {
  const isPlayActive =
    playEnabled !== undefined
      ? playEnabled
      : Boolean(config.playV2?.enabled && !config.playV2?.standaloneMode);
  const isSocialActive =
    socialEnabled !== undefined ? socialEnabled : Boolean(config.social?.enabled);
  const assistantCfg = config.assistant;
  if (assistantCfg?.enabled === false) return null;

  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<Array<{ id: string; question: string; answer: string; actionLabel?: string; actionUrl?: string; moduleTarget?: AssistantModuleTarget }>>([]);

  const quickItems = useMemo<QuickReplyItem[]>(() => {
    const scheduleText =
      config.schedule && config.schedule.length > 0
        ? config.schedule.map((s) => `${s.time ? `${s.time} · ` : ''}${s.title}`).join(' | ')
        : 'El anfitrión aún no ha publicado el cronograma detallado.';

    const venueText = config.location?.venueName
      ? `${config.location.venueName}${config.location.address ? ` (${config.location.address})` : ''}.`
      : 'El anfitrión aún no ha registrado la dirección exacta del lugar.';

    const dressText = config.dressCode?.title
      ? `${config.dressCode.title}${config.dressCode.description ? ` — ${config.dressCode.description}` : ''}${config.dressCode.paletteNotes ? ` (${config.dressCode.paletteNotes})` : ''}.`
      : 'El anfitrión aún no ha especificado el código de vestuario.';

    const giftText = config.giftInfo?.title
      ? `${config.giftInfo.title}${config.giftInfo.description ? `: ${config.giftInfo.description}` : ''}.`
      : 'El anfitrión aún no ha configurado la sección de regalos.';

    const base: QuickReplyItem[] = [
      {
        id: 'schedule',
        label: 'Horarios',
        question: '¿Cuáles son los horarios del evento?',
        answer: scheduleText,
        icon: Clock,
      },
      {
        id: 'location',
        label: 'Ubicación',
        question: '¿Dónde se realizará la celebración?',
        answer: venueText,
        icon: MapPin,
      },
      {
        id: 'maps',
        label: 'Google Maps',
        question: '¿Cómo llego con Google Maps?',
        answer: config.location?.googleMapsUrl
          ? `Puedes abrir la ruta directa hacia ${config.location.venueName || 'la sede'} en Google Maps.`
          : 'El enlace de Google Maps aún no ha sido configurado por el anfitrión.',
        icon: Navigation,
        actionLabel: config.location?.googleMapsUrl ? 'Abrir Google Maps' : undefined,
        actionUrl: config.location?.googleMapsUrl || undefined,
      },
      {
        id: 'waze',
        label: 'Waze',
        question: '¿Cómo llego con Waze?',
        answer: config.location?.wazeUrl
          ? `Abre Waze para iniciar navegación hacia ${config.location.venueName || 'la sede'}.`
          : 'El enlace de Waze aún no ha sido configurado por el anfitrión.',
        icon: Navigation,
        actionLabel: config.location?.wazeUrl ? 'Abrir Waze' : undefined,
        actionUrl: config.location?.wazeUrl || undefined,
      },
      {
        id: 'dress',
        label: 'Vestuario',
        question: '¿Cuál es el código de vestimenta?',
        answer: dressText,
        icon: Shirt,
      },
      {
        id: 'gifts',
        label: 'Regalos',
        question: '¿Cuál es la información de regalos?',
        answer: giftText,
        icon: Gift,
      },
      {
        id: 'rsvp',
        label: 'Confirmar asistencia',
        question: '¿Cómo confirmo mi asistencia?',
        answer: 'Puedes confirmar tu asistencia, acompañantes y restricciones alimentarias en la sección RSVP.',
        icon: CheckCircle2,
        actionLabel: onNavigateModule ? 'Ir a Confirmar Asistencia' : undefined,
        moduleTarget: 'rsvp',
      },
      {
        id: 'table',
        label: 'Consulta de mesa',
        question: '¿Cómo consulto mi mesa asignada?',
        answer: 'Abre tu pase digital o la sección Mi Mesa para ver tu mesa asignada y código QR de ingreso.',
        icon: Utensils,
        actionLabel: onNavigateModule ? 'Ver Mi Mesa' : undefined,
        moduleTarget: 'table',
      },
      ...(isSocialActive
        ? [
            {
              id: 'photos',
              label: 'Aurevia Social',
              question: '¿Dónde comparto y veo las fotografías del evento?',
              answer:
                'En Aurevia Social encuentras el muro privado, la gran galería del evento, reacciones, comentarios y dedicatorias.',
              icon: Images,
              actionLabel: onNavigateModule ? 'Ir a Aurevia Social' : undefined,
              moduleTarget: 'photos' as AssistantModuleTarget,
            },
            {
              id: 'camera',
              label: 'Cámara',
              question: '¿Cómo uso la cámara con marcos?',
              answer:
                'Abre la Cámara integrada de Aurevia Social desde tu teléfono sin instalar aplicaciones.',
              icon: Camera,
              actionLabel: onNavigateModule ? 'Abrir Cámara' : undefined,
              moduleTarget: 'camera' as AssistantModuleTarget,
            },
          ]
        : []),
      ...(isPlayActive
        ? [
            {
              id: 'games',
              label: 'Aurevia Play',
              question: '¿Qué desafíos interactivos están disponibles?',
              answer:
                'Participa en los cuatro desafíos de Aurevia Play (¿Cuánto me conoces?, El gran dilema, Cuatro momentos y El mensaje secreto) desde la sección Aurevia Play.',
              icon: Gamepad2,
              actionLabel: onNavigateModule ? 'Entrar a los juegos' : undefined,
              moduleTarget: 'games' as AssistantModuleTarget,
            },
          ]
        : []),
      {
        id: 'help',
        label: 'Ayuda',
        question: 'Necesito ayuda adicional',
        answer:
          'Si tienes inconvenientes con tu pase o algún dato no aparece aquí, comunícate directamente con los organizadores o anfitriones del evento.',
        icon: HelpCircle,
      },
    ];

    const custom = (assistantCfg?.customFaqs ?? []).map((f) => ({
      id: `custom-${f.id}`,
      label: f.label,
      question: f.question,
      answer: f.answer || 'Información no configurada aún.',
      icon: Sparkles,
    }));

    return [...base, ...custom];
  }, [config, assistantCfg?.customFaqs, onNavigateModule]);

  const handlePick = (item: QuickReplyItem) => {
    setHistory((prev) => [
      ...prev.slice(-4),
      {
        id: `${item.id}-${Date.now()}`,
        question: item.question,
        answer: item.answer,
        actionLabel: item.actionLabel,
        actionUrl: item.actionUrl,
        moduleTarget: item.moduleTarget,
      },
    ]);
  };

  return (
    <div
      className={`fixed left-4 z-40 ${hasBottomNav ? 'bottom-20 md:bottom-6' : 'bottom-5'}`}
    >
      {open ? (
        <div className="w-[330px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl border border-[#C5A059]/45 bg-[#FAF7F2] shadow-2xl">
          <div className="flex items-center justify-between bg-[#14261F] px-4 py-3 text-[#FAF7F2]">
            <div className="flex items-center gap-2">
              <MessageCircleHeart className="h-4 w-4 text-[#D4AF37]" />
              <div>
                <p className="text-xs font-bold">{assistantCfg?.title || 'Asistente del Evento'}</p>
                <p className="text-[10px] text-[#F3DFA2]/80">Respuestas oficiales del evento</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1 text-white/75 hover:bg-white/10 hover:text-white"
              aria-label="Cerrar asistente"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-64 space-y-2.5 overflow-y-auto p-3.5 text-xs">
            <div className="rounded-2xl rounded-tl-sm border border-[#C5A059]/25 bg-white p-3 text-[#1F2421] shadow-sm">
              {assistantCfg?.welcomeMessage ||
                '¡Hola! Selecciona una opción rápida para consultar la información oficial del evento.'}
            </div>

            {history.map((entry) => (
              <div key={entry.id} className="space-y-1.5">
                <div className="ml-6 rounded-2xl rounded-tr-sm bg-[#14261F] px-3 py-2 text-right text-[11px] font-medium text-[#FAF7F2]">
                  {entry.question}
                </div>
                <div className="mr-4 rounded-2xl rounded-tl-sm border border-[#C5A059]/25 bg-white p-3 text-[#1F2421] shadow-sm">
                  <p>{entry.answer}</p>
                  {entry.actionUrl && (
                    <a
                      href={entry.actionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#14261F] px-2.5 py-1 text-[11px] font-bold text-[#F3DFA2]"
                    >
                      {entry.actionLabel}
                    </a>
                  )}
                  {entry.moduleTarget && entry.actionLabel && onNavigateModule && (
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateModule(entry.moduleTarget!);
                        setOpen(false);
                      }}
                      className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#C5A059] px-2.5 py-1 text-[11px] font-bold text-[#14261F]"
                    >
                      {entry.actionLabel}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-[#C5A059]/20 bg-white/85 p-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-graphite/60">
              Accesos rápidos
            </p>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
              {quickItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePick(item)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#C5A059]/35 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#14261F] transition hover:bg-[#14261F] hover:text-[#F3DFA2]"
                  >
                    <Icon className="h-3 w-3" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/60 bg-[#14261F] px-4 py-2.5 text-xs font-bold text-[#FAF7F2] shadow-xl transition hover:scale-105 hover:bg-[#1F3A30]"
        >
          <MessageCircleHeart className="h-4 w-4 text-[#D4AF37]" />
          <span>Asistente</span>
        </button>
      )}
    </div>
  );
}
