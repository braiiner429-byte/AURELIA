import { CinematicFooter } from '@/features/public/aurevia-next/CinematicFooter';
import { EditorialPlans } from '@/features/public/aurevia-next/EditorialPlans';
import { ExperienceConfigurator } from '@/features/public/aurevia-next/ExperienceConfigurator';
import { useCommercialExperienceJourney } from '@/features/public/aurevia-next/useCommercialExperienceJourney';
import { usePageSeo } from '@/lib/seo';

/**
 * Portal directo `/experiencias` y `/demo`:
 * Comparte exactamente el mismo motor `useCommercialExperienceJourney`, configurador en 6 pasos,
 * planes editoriales y cierre cinematográfico que la página principal.
 */
export function DemoHubPage() {
  usePageSeo({
    title: 'Experiencias y Demostraciones Interactivas · AUREVIA',
    description:
      'Explora las 18 combinaciones de celebración y planes oficiales de Aurevia: Invita, Recuerda y Celebra.',
    canonicalPath: '/experiencias',
  });

  const journey = useCommercialExperienceJourney({ alwaysSyncUrl: true });

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#342D27]">
      <ExperienceConfigurator journey={journey} standalone />
      <EditorialPlans journey={journey} />
      <CinematicFooter whatsappUrl={journey.whatsappUrl} />
    </div>
  );
}
