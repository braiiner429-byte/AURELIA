import { Sparkles } from 'lucide-react';
import type { InvitationConfig } from '@/types/template.types';

export function EventDressCode({ config }: { config: InvitationConfig }) {
  return (
    <section
      className={`mx-4 my-4 rounded-2xl border p-6 text-center shadow-sm anim-${config.animationStyle}`}
      style={{
        backgroundColor: 'var(--ev-surface)',
        borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
      }}
    >
      <Sparkles className="mx-auto mb-2 h-5 w-5" style={{ color: 'var(--ev-accent-ink, var(--ev-accent))' }} />
      <p
        className="text-[10px] font-bold uppercase tracking-[0.25em]"
        style={{ color: 'var(--ev-accent-ink, var(--ev-accent))' }}
      >
        Código de Vestimenta
      </p>
      <h2
        className="mt-1 text-2xl font-bold"
        style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
      >
        {config.dressCode.title || 'Etiqueta Formal'}
      </h2>
      {config.dressCode.description && (
        <p className="mt-2 text-xs leading-relaxed opacity-85">{config.dressCode.description}</p>
      )}
      {config.dressCode.paletteNotes && (
        <p
          className="mt-3 inline-block rounded-full border px-3 py-1 text-[11px] font-medium"
          style={{
            borderColor: 'color-mix(in srgb, var(--ev-accent) 45%, transparent)',
            backgroundColor: 'var(--ev-bg)',
          }}
        >
          {config.dressCode.paletteNotes}
        </p>
      )}
    </section>
  );
}
