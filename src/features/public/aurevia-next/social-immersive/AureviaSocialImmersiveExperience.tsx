import { useMemo } from 'react';
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import { getSocialCategoryBundle } from './socialGalleryContent';
import { SocialGalleryStage } from './SocialGalleryStage';
import './socialGallery.css';

interface Props {
  category: CelebrationCategoryId;
  reducedMotion: boolean;
}

/**
 * ESCENA AUREVIA SOCIAL — INVITACIÓN COMERCIAL EN PÁGINA PRINCIPAL
 * Conserva el contrato de props con HomePage.tsx y dirige hacia `/social-experience/`
 * sin importar el motor tridimensional de Atelier UI en el bundle principal.
 */
export function AureviaSocialImmersiveExperience({
  category,
  reducedMotion,
}: Props) {
  const bundle = useMemo(() => getSocialCategoryBundle(category), [category]);

  return (
    <section
      id="social"
      aria-label="Aurevia Social — Tu celebración. Tu propia red social."
      className="aurevia-social-immersive scroll-mt-16 relative bg-[#FAF7F2] text-[#342D27]"
    >
      <span id="aurevia-social" aria-hidden="true" className="scroll-mt-16" />
      <SocialGalleryStage bundle={bundle} reducedMotion={reducedMotion} />
    </section>
  );
}
