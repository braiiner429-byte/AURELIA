import type { CSSProperties } from 'react';
import type { InvitationConfig, SectionId } from '@/types/template.types';
import { EventCountdown } from './EventCountdown';
import { EventCover } from './EventCover';
import { EventDressCode } from './EventDressCode';
import { EventFooter } from './EventFooter';
import { EventGallery } from './EventGallery';
import { EventGiftInfo } from './EventGiftInfo';
import { EventLocation } from './EventLocation';
import { EventMessage } from './EventMessage';
import { EventRSVP } from './EventRSVP';
import { EventSchedule } from './EventSchedule';

interface UniversalInvitationRendererProps {
  config: InvitationConfig;
  signedUrls: Record<string, string>;
  viewportMode?: 'mobile' | 'desktop';
  isDraftPreview?: boolean;
}

export function UniversalInvitationRenderer({
  config,
  signedUrls,
  viewportMode = 'mobile',
  isDraftPreview = false,
}: UniversalInvitationRendererProps) {
  const themeVars: CSSProperties = {
    ['--ev-primary' as string]: config.theme.primaryColor,
    ['--ev-secondary' as string]: config.theme.secondaryColor,
    ['--ev-accent' as string]: config.theme.accentColor,
    ['--ev-bg' as string]: config.theme.backgroundColor,
    ['--ev-surface' as string]: config.theme.surfaceColor,
    ['--ev-text' as string]: config.theme.textColor,
    ['--ev-font-heading' as string]: `"${config.theme.fontHeading}", Georgia, serif`,
    ['--ev-font-body' as string]: `"${config.theme.fontBody}", system-ui, sans-serif`,
    backgroundColor: config.theme.backgroundColor,
    color: config.theme.textColor,
    fontFamily: `"${config.theme.fontBody}", system-ui, sans-serif`,
  };

  function renderSection(id: SectionId) {
    switch (id) {
      case 'cover':
        return <EventCover key={id} config={config} signedUrls={signedUrls} />;
      case 'countdown':
        return <EventCountdown key={id} config={config} />;
      case 'message':
        return <EventMessage key={id} config={config} />;
      case 'location':
        return <EventLocation key={id} config={config} />;
      case 'schedule':
        return <EventSchedule key={id} config={config} />;
      case 'dress_code':
        return <EventDressCode key={id} config={config} />;
      case 'gift_info':
        return <EventGiftInfo key={id} config={config} />;
      case 'gallery':
        return <EventGallery key={id} config={config} signedUrls={signedUrls} />;
      case 'rsvp':
        return <EventRSVP key={id} config={config} />;
      case 'footer':
        return <EventFooter key={id} config={config} />;
    }
  }

  return (
    <div
      style={themeVars}
      className={
        viewportMode === 'mobile'
          ? 'mx-auto min-h-full w-full max-w-[440px] pb-8'
          : 'mx-auto min-h-full w-full max-w-[680px] pb-10'
      }
    >
      {isDraftPreview && (
        <div
          className="sticky top-0 z-20 border-b px-3 py-1.5 text-center text-[10px] font-bold uppercase tracking-widest"
          style={{
            backgroundColor: config.theme.accentColor,
            color: '#14261F',
            borderColor: 'rgba(0,0,0,0.12)',
          }}
        >
          Vista Previa del Borrador · No visible al público hasta publicar
        </div>
      )}

      {/* Marco sutil para Royal Emerald (botánico) o Luxury Classic */}
      <div className="relative">
        {config.templateId === 'royal_emerald' && (
          <div
            className="pointer-events-none flex justify-between px-4 pt-3 opacity-50"
            aria-hidden="true"
            style={{ color: config.theme.accentColor }}
          >
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <path
                d="M4 24C4 14 10 6 22 4C18 14 12 20 4 24Z"
                stroke="currentColor"
                strokeWidth="1.3"
              />
            </svg>
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <path
                d="M24 24C24 14 18 6 6 4C10 14 16 20 24 24Z"
                stroke="currentColor"
                strokeWidth="1.3"
              />
            </svg>
          </div>
        )}

        {config.sections.filter((s) => s.enabled).map((s) => renderSection(s.id))}
      </div>
    </div>
  );
}
