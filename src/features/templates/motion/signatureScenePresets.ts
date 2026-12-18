export const MOTION_PRESETS = {
  sutil: { light: 0.5, dust: 0.54, amplitude: 0.48, mobile: [20, 8, 4], desktop: [35, 12, 6] },
  elegante: { light: 0.75, dust: 0.8, amplitude: 0.76, mobile: [28, 11, 5], desktop: [48, 17, 8] },
  deslumbrante: { light: 1, dust: 1, amplitude: 1, mobile: [36, 14, 7], desktop: [60, 21, 10] },
} as const;

export type MotionPreset = keyof typeof MOTION_PRESETS;
export const INITIAL_OPTIONS = { particles: true, light: true, reflections: true, parallax: true, interaction: true };
export type MotionOptions = typeof INITIAL_OPTIONS;

export const SCENE_ENERGY: Record<string, number> = {
  cover: 1, message: 0.57, countdown: 0.53, location: 0.32, schedule: 0.35,
  dress_code: 0.38, gift_info: 0.4, gallery: 0.94, experiences: 0.74, rsvp: 0.3, footer: 1,
};
