import type { TemplateId } from '@/types/template.types';
import { AureviaDiamond } from '@/components/brand';

/**
 * Ornamento editorial sutil para las tarjetas de invitación.
 * Incorpora las proporciones geométricas del rombo de AUREVIA con líneas finas
 * sin texto ni elementos publicitarios, respetando la paleta de cada evento.
 */
export function TemplateOrnament({ templateId }: { templateId: TemplateId }) {
  if (templateId === 'royal_emerald') {
    return (
      <div className="my-2.5 flex items-center justify-center gap-3 opacity-85" aria-hidden="true">
        <span
          data-anim-divider
          className="h-px w-12"
          style={{
            background: 'linear-gradient(90deg, transparent, var(--ev-accent))',
          }}
        />
        <AureviaDiamond behavior="static" size={14} color="var(--ev-accent)" withLines />
        <span
          data-anim-divider
          className="h-px w-12"
          style={{
            background: 'linear-gradient(270deg, transparent, var(--ev-accent))',
          }}
        />
      </div>
    );
  }

  return (
    <div className="my-2.5 flex items-center justify-center gap-2.5 opacity-85" aria-hidden="true">
      <span
        data-anim-divider
        className="h-px w-10"
        style={{
          background: 'linear-gradient(90deg, transparent, var(--ev-accent))',
        }}
      />
      <AureviaDiamond behavior="static" size={12} color="var(--ev-accent)" />
      <span
        data-anim-divider
        className="h-px w-10"
        style={{
          background: 'linear-gradient(270deg, transparent, var(--ev-accent))',
        }}
      />
    </div>
  );
}
