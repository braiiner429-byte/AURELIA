import { useState } from 'react';
import { Heart, PartyPopper, Sparkles, ThumbsUp } from 'lucide-react';
import { sendLiveReaction } from '@/features/play/api/playApi';
import type { ReactionType } from '@/types/play.types';

interface LiveReactionsBarProps {
  slug: string;
  reactions?: Partial<Record<ReactionType, number>>;
  disabled?: boolean;
}

const REACTION_BUTTONS: Array<{
  type: ReactionType;
  label: string;
  icon: typeof Heart;
  colorClass: string;
}> = [
  { type: 'heart', label: 'Amor', icon: Heart, colorClass: 'text-rose-600' },
  { type: 'clap', label: 'Aplausos', icon: ThumbsUp, colorClass: 'text-amber-600' },
  { type: 'party', label: 'Fiesta', icon: PartyPopper, colorClass: 'text-emerald-700' },
  { type: 'star', label: 'Estrella', icon: Sparkles, colorClass: 'text-[#C5A059]' },
];

export function LiveReactionsBar({ slug, reactions, disabled }: LiveReactionsBarProps) {
  const [cooldown, setCooldown] = useState(false);
  const [localMsg, setLocalMsg] = useState<string | null>(null);

  const handleReact = async (type: ReactionType) => {
    if (cooldown || disabled) return;
    setCooldown(true);
    setLocalMsg(null);
    try {
      await sendLiveReaction(slug, type);
    } catch (err) {
      setLocalMsg(err instanceof Error ? err.message : 'Espera un momento...');
    } finally {
      window.setTimeout(() => setCooldown(false), 1050);
    }
  };

  return (
    <div className="rounded-2xl border border-[#C5A059]/30 bg-white p-3.5 shadow-sm">
      <div className="flex items-center justify-between gap-2 pb-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#14261F]">
          Reacciones en Vivo
        </span>
        {localMsg && <span className="text-[10px] text-amber-700">{localMsg}</span>}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {REACTION_BUTTONS.map((btn) => {
          const Icon = btn.icon;
          const count = reactions?.[btn.type] ?? 0;
          return (
            <button
              key={btn.type}
              type="button"
              disabled={cooldown || disabled}
              onClick={() => void handleReact(btn.type)}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[#14261F]/10 bg-[#FAF7F2] py-2.5 text-xs font-semibold transition active:scale-95 disabled:opacity-60"
            >
              <Icon className={`h-5 w-5 ${btn.colorClass}`} />
              <span className="text-[10px] text-[#1F2421]/80">{btn.label}</span>
              <span className="font-mono text-[11px] font-bold text-[#14261F]">{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
