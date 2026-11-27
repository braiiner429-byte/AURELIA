import { useState } from 'react';
import {
  Armchair,
  BookHeart,
  CalendarCheck,
  Camera,
  Disc3,
  Gamepad2,
  Home,
  Images,
  Mic,
  MoreHorizontal,
  X,
} from 'lucide-react';
import type { NavigationConfig } from '@/types/template.types';

export type IntegratedNavSection =
  | 'home'
  | 'photos'
  | 'camera'
  | 'games'
  | 'messages'
  | 'voice'
  | 'table'
  | 'dj'
  | 'rsvp';

interface InvitationBottomNavProps {
  activeSection: IntegratedNavSection;
  onSelectSection: (section: IntegratedNavSection) => void;
  navigation?: NavigationConfig;
}

export function InvitationBottomNav({
  activeSection,
  onSelectSection,
  navigation,
}: InvitationBottomNavProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  if (navigation?.enabled === false) return null;

  const mods = navigation?.modules ?? {
    photos: true,
    camera: true,
    games: true,
    messages: true,
    voice: true,
    table: true,
    dj: true,
  };

  const stage = navigation?.stage ?? 'during';

  const moreItems: Array<{ id: IntegratedNavSection; label: string; icon: typeof BookHeart; enabled: boolean }> = (
    [
      { id: 'messages' as const, label: 'Dedicatorias', icon: BookHeart, enabled: mods.messages },
      { id: 'voice' as const, label: 'Mensajes de Voz', icon: Mic, enabled: mods.voice },
      { id: 'table' as const, label: 'Consulta de Mesa', icon: Armchair, enabled: mods.table },
      { id: 'dj' as const, label: 'Cabina DJ', icon: Disc3, enabled: mods.dj && stage !== 'after' },
      { id: 'rsvp' as const, label: 'Confirmar Asistencia', icon: CalendarCheck, enabled: stage === 'before' },
    ] satisfies Array<{ id: IntegratedNavSection; label: string; icon: typeof BookHeart; enabled: boolean }>
  ).filter((item) => item.enabled);

  const primaryItems: Array<{ id: IntegratedNavSection; label: string; icon: typeof Home; enabled: boolean }> = (
    [
      { id: 'home' as const, label: 'Inicio', icon: Home, enabled: true },
      { id: 'photos' as const, label: 'Fotografías', icon: Images, enabled: mods.photos },
      { id: 'camera' as const, label: 'Cámara', icon: Camera, enabled: mods.camera && stage !== 'after' },
      { id: 'games' as const, label: 'Juegos', icon: Gamepad2, enabled: mods.games && stage === 'during' },
    ] satisfies Array<{ id: IntegratedNavSection; label: string; icon: typeof Home; enabled: boolean }>
  ).filter((item) => item.enabled);

  const isMoreActive = moreItems.some((m) => m.id === activeSection);

  return (
    <>
      {moreOpen && moreItems.length > 0 && (
        <div
          className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[1px]"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="fixed bottom-20 right-4 w-64 rounded-3xl border border-[#C5A059]/40 bg-[#14261F] p-3 text-[#FAF7F2] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#D4AF37]">
                Más experiencias
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-full p-1 text-white/70 hover:bg-white/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1">
              {moreItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectSection(item.id);
                      setMoreOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                      active
                        ? 'bg-[#D4AF37] text-[#14261F]'
                        : 'text-[#FAF7F2]/90 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Navegación integrada del evento"
        className="fixed bottom-3 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 rounded-full border border-[#C5A059]/45 bg-[#14261F]/95 px-2 py-1.5 text-[#FAF7F2] shadow-2xl backdrop-blur-md"
      >
        <div className="flex items-center justify-around gap-1">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onSelectSection(item.id);
                }}
                className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition ${
                  active
                    ? 'bg-[#D4AF37] text-[#14261F] shadow-sm'
                    : 'text-[#FAF7F2]/80 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate max-w-[68px]">{item.label}</span>
              </button>
            );
          })}

          {moreItems.length > 0 && (
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition ${
                isMoreActive || moreOpen
                  ? 'bg-[#D4AF37] text-[#14261F] shadow-sm'
                  : 'text-[#FAF7F2]/80 hover:text-white'
              }`}
            >
              <MoreHorizontal className="h-4 w-4" />
              <span>Más</span>
            </button>
          )}
        </div>
      </nav>
    </>
  );
}
