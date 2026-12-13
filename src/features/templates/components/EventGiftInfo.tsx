import { Gift } from 'lucide-react';
import type { InvitationConfig } from '@/types/template.types';

export function EventGiftInfo({ config }: { config: InvitationConfig }) {
  return (
    <section
      className={`mx-4 my-4 rounded-2xl border p-6 text-center shadow-sm anim-${config.animationStyle}`}
      style={{
        backgroundColor: 'var(--ev-surface)',
        borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
      }}
    >
      <Gift className="mx-auto mb-2 h-5 w-5" style={{ color: 'var(--ev-accent-ink, var(--ev-accent))' }} />
      <p
        className="text-[10px] font-bold uppercase tracking-[0.25em]"
        style={{ color: 'var(--ev-accent-ink, var(--ev-accent))' }}
      >
        Obsequios
      </p>
      <h2
        className="mt-1 text-2xl font-bold"
        style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
      >
        {config.giftInfo.title || 'Mesa de Regalos'}
      </h2>
      {config.giftInfo.description && (
        <p className="mt-2 text-xs leading-relaxed opacity-85">{config.giftInfo.description}</p>
      )}
      {config.giftInfo.note && (
        <p className="mt-2 text-[11px] italic opacity-75">{config.giftInfo.note}</p>
      )}
    </section>
  );
}
