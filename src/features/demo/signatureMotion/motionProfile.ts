import { navigationConfigSchema, type InvitationConfig } from '@/types/template.types';

export const BABY_EMMA_PALETTE = {
  base: '#F1E7D7',
  shade: '#E5D2B8',
  metal: '#C6A16B',
  gold: '#E8CA8C',
  pearl: '#FFF7E6',
  ink: '#594637',
  muted: '#78634F',
};

export { MOTION_PRESETS, INITIAL_OPTIONS, type MotionPreset, type MotionOptions } from '@/features/templates/motion/signatureScenePresets';

export function configureBabyEmma(config: InvitationConfig, original: InvitationConfig): InvitationConfig {
  const order = ['cover', 'message', 'countdown', 'location', 'schedule', 'dress_code', 'gift_info', 'gallery', 'rsvp', 'footer'];
  return {
    ...config,
    heroPhotoPath: original.heroPhotoPath,
    navigation: { ...navigationConfigSchema.parse(config.navigation ?? {}), stage: 'before' },
    sections: [...config.sections].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)),
    theme: {
      ...config.theme,
      primaryColor: BABY_EMMA_PALETTE.ink,
      secondaryColor: BABY_EMMA_PALETTE.shade,
      accentColor: BABY_EMMA_PALETTE.metal,
      backgroundColor: BABY_EMMA_PALETTE.base,
      surfaceColor: BABY_EMMA_PALETTE.pearl,
      textColor: BABY_EMMA_PALETTE.ink,
    },
    motion: config.motion && {
      ...config.motion, introType: 'none', sectionTransition: 'none', particlesEnabled: false,
      goldSweepEnabled: false, parallaxEnabled: false, confettiEnabled: false,
    },
  };
}
