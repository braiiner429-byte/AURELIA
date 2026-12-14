import type { SignatureScene, TemplateCategory } from '@/types/template.types';

export const SIGNATURE_EFFECTS = {
  light: { label: 'Luz ambiental', description: 'Halos que siguen el recorrido y heredan el acento del evento.', where: 'Toda la invitación' },
  particles: { label: 'Destellos', description: 'Partículas en los márgenes para preservar la lectura.', where: 'Toda la invitación' },
  reflections: { label: 'Marco luminoso', description: 'Reflejo que recorre el perímetro de la foto.', where: 'Portada' },
  parallax: { label: 'Profundidad fotográfica', description: 'Movimiento suave según el desplazamiento.', where: 'Portada y galería' },
  reveals: { label: 'Revelados cinematográficos', description: 'Máscaras y entradas escalonadas al recorrer la invitación.', where: 'Portada, mensaje, galería y otras escenas' },
  interaction: { label: 'Respuesta al toque y al cursor', description: 'Desplaza la luz con el cursor y responde a los toques en la fotografía.', where: 'Atmósfera y fotografía' },
} satisfies Record<keyof SignatureScene['effects'], { label: string; description: string; where: string }>;

export const SIGNATURE_STYLES = [
  { name: 'Romántica', category: 'wedding', intensity: 'elegante', composition: 'arco', speed: 'slow' },
  { name: 'Real', category: 'quinceanera', intensity: 'deslumbrante', composition: 'arco', speed: 'balanced' },
  { name: 'Cine', category: 'birthday_vip', intensity: 'deslumbrante', composition: 'panoramica', speed: 'lively' },
  { name: 'Etérea', category: 'baby_shower', intensity: 'elegante', composition: 'arco', speed: 'slow' },
  { name: 'Editorial', category: 'graduation', intensity: 'elegante', composition: 'editorial', speed: 'balanced' },
  { name: 'Corporativa', category: 'corporate', intensity: 'sutil', composition: 'panoramica', speed: 'slow' },
] as const satisfies ReadonlyArray<{
  name: string; category: TemplateCategory; intensity: SignatureScene['intensity'];
  composition: SignatureScene['composition']; speed: SignatureScene['speed'];
}>;

export const SIGNATURE_PALETTES = [
  ['Esmeralda real', '#14392F', '#102D25', '#214638', '#DFBF86', '#FFF6E8'],
  ['Romance champaña', '#B98961', '#F1E7D7', '#FFF7E6', '#C6A16B', '#594637'],
  ['Rosa elegante', '#B37B87', '#F3E1E1', '#FFF4F1', '#B97584', '#502F38'],
  ['Medianoche', '#304D68', '#12212D', '#243648', '#ADC4D6', '#F0F6FA'],
  ['Lavanda', '#957DA6', '#EDE3F3', '#F9F2FF', '#A78FB7', '#483351'],
  ['Perla', '#A89786', '#F5EFE6', '#FFFAF2', '#C3AE90', '#484039'],
  ['Borgoña', '#722F42', '#2B1520', '#45212E', '#E1A98C', '#FFF1E7'],
  ['Obsidiana', '#756043', '#1B1817', '#302823', '#E5C17F', '#F8EDDB'],
] as const;
