import type { InvitationConfig } from '@/types/template.types';
import { TemplateOrnament } from './TemplateOrnament';

export function EventMessage({ config }: { config: InvitationConfig }) {
  return (
    <section
      className={`mx-4 my-4 rounded-2xl border p-6 text-center shadow-sm anim-${config.animationStyle}`}
      style={{
        backgroundColor: 'var(--ev-surface)',
        borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
      }}
    >
      <h2
        className="text-2xl font-bold sm:text-3xl"
        style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
      >
        {config.customMessages.welcomeTitle || 'Bienvenidos'}
      </h2>
      <TemplateOrnament templateId={config.templateId} />
      <p className="mt-2 text-xs leading-relaxed opacity-85 sm:text-sm">
        {config.customMessages.welcomeBody || config.description}
      </p>
    </section>
  );
}
