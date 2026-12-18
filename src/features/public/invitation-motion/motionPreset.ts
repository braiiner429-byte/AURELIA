import { SIGNATURE_DEMO_LINKS } from '@/features/demo/signatureDemoLinks';

interface PetalFlight {
  path: string;
  seconds: number;
  delay: number;
  frontFrom: number;
  frontUntil: number;
  scale: number;
}

export interface InvitationMotionPreset {
  opening: { enabled: boolean; seconds: number };
  lettering: { enabled: boolean; seconds: number; stagger: number };
  depth: { enabled: boolean; backgroundTravel: number; portraitTravel: number };
  liveFrame: { enabled: boolean; seconds: number };
  petals: { enabled: boolean; color: string; flights: readonly PetalFlight[] };
}

export const romanticMotionPreset: InvitationMotionPreset = {
  opening: { enabled: true, seconds: 0.95 },
  lettering: { enabled: true, seconds: 0.64, stagger: 0.035 },
  depth: { enabled: true, backgroundTravel: 30, portraitTravel: 13 },
  liveFrame: { enabled: true, seconds: 5.2 },
  petals: {
    enabled: true,
    color: '#EDC693',
    flights: [
      { path: 'M -25 285 C 44 265 23 505 146 514 C 227 520 281 592 419 595', seconds: 7.2, delay: 0.25, frontFrom: 0.49, frontUntil: 0.87, scale: 1.05 },
      { path: 'M 428 222 C 355 205 390 420 294 448 C 188 481 123 656 -20 666', seconds: 9.3, delay: 2.1, frontFrom: 0.53, frontUntil: 0.9, scale: 0.72 },
      { path: 'M 52 -20 C 46 98 260 163 230 255 C 200 358 310 445 423 473', seconds: 10.1, delay: 3.4, frontFrom: 0.68, frontUntil: 0.92, scale: 0.6 },
    ],
  },
};

// Datos mínimos de portada. El resto de la celebración se carga al abrir.
export const motionCover = {
  honorees: ['Valeria', 'Alejandro'],
  monogram: 'V & A',
  date: '2027-12-19T16:30:00-05:00',
  timezone: 'America/Bogota',
} as const;
export const motionRsvpScope = `motion-lab:${SIGNATURE_DEMO_LINKS.slug}`;
