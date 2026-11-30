import {
  Armchair,
  CalendarCheck,
  Gamepad2,
  Home,
  Sparkles,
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
  playEnabled?: boolean;
  socialEnabled?: boolean;
}

export function InvitationBottomNav({
  activeSection,
  onSelectSection,
  navigation,
  playEnabled = false,
  socialEnabled = false,
}: InvitationBottomNavProps) {
  if (navigation?.enabled === false) return null;
  if (!socialEnabled && !playEnabled) return null;

  const mods = navigation?.modules ?? {
    photos: true,
    camera: true,
    games: true,
    messages: true,
    voice: false,
    table: true,
    dj: false,
  };

  const stage = navigation?.stage ?? 'during';

  const items: Array<{
    id: IntegratedNavSection;
    label: string;
    icon: typeof Home;
    enabled: boolean;
  }> = (
    [
      { id: 'home' as const, label: 'Invitación', icon: Home, enabled: true },
      { id: 'photos' as const, label: 'Social', icon: Sparkles, enabled: Boolean(socialEnabled) },
      { id: 'games' as const, label: 'Play', icon: Gamepad2, enabled: Boolean(playEnabled) },
      { id: 'rsvp' as const, label: 'Confirmar', icon: CalendarCheck, enabled: stage === 'before' },
      { id: 'table' as const, label: 'Mesa', icon: Armchair, enabled: mods.table && stage !== 'before' },
    ]
  ).filter((item) => item.enabled);

  return (
    <nav
      aria-label="Navegación integrada del evento"
      className="fixed bottom-3 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 rounded-full border border-[#C5A059]/45 bg-[#14261F]/95 px-2 py-1.5 text-[#FAF7F2] shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center justify-around gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition ${
                active
                  ? 'bg-[#C5A059] text-[#14261F]'
                  : 'text-[#FAF7F2]/85 hover:bg-white/10'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
