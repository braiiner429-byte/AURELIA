import type { TemplateId } from '@/types/template.types';

export function TemplateOrnament({ templateId }: { templateId: TemplateId }) {
  if (templateId === 'royal_emerald') {
    return (
      <div className="my-2 flex items-center justify-center gap-3 opacity-85" aria-hidden="true">
        <span data-anim-divider className="h-px w-10" style={{ backgroundColor: 'var(--ev-accent)' }} />
        <svg
          width="26"
          height="16"
          viewBox="0 0 26 16"
          fill="none"
          style={{ color: 'var(--ev-accent)' }}
        >
          <path
            d="M13 14C13 9 9 5 3 4C4 9 8 13 13 14ZM13 14C13 9 17 5 23 4C22 9 18 13 13 14ZM13 2V14"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span data-anim-divider className="h-px w-10" style={{ backgroundColor: 'var(--ev-accent)' }} />
      </div>
    );
  }

  return (
    <div className="my-2 flex items-center justify-center gap-2.5 opacity-80" aria-hidden="true">
      <span data-anim-divider className="h-px w-10" style={{ backgroundColor: 'var(--ev-accent)' }} />
      <span
        className="h-1.5 w-1.5 rotate-45"
        style={{ backgroundColor: 'var(--ev-accent)' }}
      />
      <span data-anim-divider className="h-px w-10" style={{ backgroundColor: 'var(--ev-accent)' }} />
    </div>
  );
}
