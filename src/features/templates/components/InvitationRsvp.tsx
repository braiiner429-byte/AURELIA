import type { ComponentProps } from 'react';
import { EventRSVP } from './EventRSVP';
import { EventSimpleRSVP } from './EventSimpleRSVP';

type Props = ComponentProps<typeof EventRSVP> & {
  preview?: boolean;
  demo?: boolean;
  demoScope?: string;
};

export function InvitationRsvp({ demo, demoScope, preview, ...props }: Props) {
  if (demo || props.config.guestRsvp?.mode === 'simple') {
    return <EventSimpleRSVP key={demoScope ?? props.slug ?? props.config.templateId} config={props.config} slug={props.slug} demo={demo} demoScope={demoScope} preview={preview} />;
  }
  return <EventRSVP {...props} />;
}
