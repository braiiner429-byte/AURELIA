import type { InvitationConfig } from '@/types/template.types';
import { TemplateOrnament } from './TemplateOrnament';

export function EventFooter({ config }: { config: InvitationConfig }) {
  return (
    <footer className="px-6 py-8 text-center">
      <TemplateOrnament templateId={config.templateId} />
      {config.monogram && (
        <p
          className="mt-3 text-lg font-bold tracking-[0.3em]"
          style={{ color: 'var(--ev-accent)', fontFamily: 'var(--ev-font-heading)' }}
        >
          {config.monogram}
        </p>
      )}
      <p className="mt-2 text-xs italic opacity-80">{config.customMessages.footerNote}</p>
      <p className="mt-5 text-[9px] uppercase tracking-[0.25em] opacity-50">
        Experiencia Digital · AUREVIA
      </p>
    </footer>
  );
}
