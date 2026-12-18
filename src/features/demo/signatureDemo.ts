import { DEMO_EVENTS } from './demoEventsData';
import { SIGNATURE_DEMO_LINKS } from './signatureDemoLinks';

export const SIGNATURE_DEMO = {
  ...SIGNATURE_DEMO_LINKS,
  event: DEMO_EVENTS[SIGNATURE_DEMO_LINKS.slug],
} as const;
