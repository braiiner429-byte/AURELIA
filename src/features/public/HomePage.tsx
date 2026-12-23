import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AureviaMotionProvider } from '@/animations';
import { SIGNATURE_DEMO } from '@/features/demo/signatureDemo';
import { AureviaImmersiveGallery } from '@/features/public/aurevia-next/AureviaImmersiveGallery';
import { CinematicFooter } from '@/features/public/aurevia-next/CinematicFooter';
import { CinematicHero } from '@/features/public/aurevia-next/CinematicHero';
import { CinematicNavHeader } from '@/features/public/aurevia-next/CinematicNavHeader';
import { EditorialPlans } from '@/features/public/aurevia-next/EditorialPlans';
import { LiveExperience } from '@/features/public/aurevia-next/LiveExperience';
import { MemoriesExperience } from '@/features/public/aurevia-next/MemoriesExperience';
import { navigateToCinematicScene } from '@/features/public/aurevia-next/motionDesignSystem';
import { PlayExperience } from '@/features/public/aurevia-next/PlayExperience';
import { RSVPExperience } from '@/features/public/aurevia-next/RSVPExperience';
import { Scene04BeforeDuringAfter } from '@/features/public/aurevia-next/Scene04BeforeDuringAfter';
import { AureviaSocialImmersiveExperience } from '@/features/public/aurevia-next/social-immersive/AureviaSocialImmersiveExperience';
import { useCommercialExperienceJourney } from '@/features/public/aurevia-next/useCommercialExperienceJourney';
import { useWebVitalsProbe } from '@/features/public/aurevia-next/useWebVitalsProbe';
import { appendReturnTo } from '@/lib/demoReturnNavigation';
import { usePageSeo } from '@/lib/seo';

function detectInitialReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  const cores = navigator.hardwareConcurrency ?? 8;
  const saveData = Boolean(
    (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
  );
  return saveData || cores <= 2;
}

export function HomePage() {
  usePageSeo({
    title: 'AUREVIA — El Arte de Celebrar · Invitaciones Digitales y Experiencias Interactivas',
    description:
      'Tu celebración comienza con una invitación digital de autor y se convierte en una experiencia interactiva con confirmaciones, Aurevia Social, Aurevia Play y pantalla gigante Aurevia Live.',
    canonicalPath: '/',
  });

  const location = useLocation();
  const navigate = useNavigate();
  const [reduceMotion, setReduceMotion] = useState<boolean>(detectInitialReducedMotion);
  const [systemReducedMotion, setSystemReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const reducedMotion = reduceMotion || systemReducedMotion;
  const journey = useCommercialExperienceJourney({ alwaysSyncUrl: false });
  const { selectedCategory } = journey;
  const experiencesHref = '/experiencias';

  const perfEnabled = new URLSearchParams(location.search).get('perf') === '1';
  const vitals = useWebVitalsProbe(perfEnabled);

  // Si el navegador llega con parámetros heredados (?cat=, ?plan=, ?returnTo=), limpia la barra de direcciones al instante
  useEffect(() => {
    if (!location.search) return;
    const params = new URLSearchParams(location.search);
    if (!params.has('cat') && !params.has('plan') && !params.has('returnTo') && !params.has('exp')) {
      return;
    }
    params.delete('cat');
    params.delete('plan');
    params.delete('returnTo');
    params.delete('exp');
    const nextSearch = params.toString();
    const nextHash = location.hash.startsWith('#plan-editorial-') ? '#planes' : location.hash;
    const cleanUrl = `${location.pathname}${nextSearch ? `?${nextSearch}` : ''}${nextHash}`;
    window.history.replaceState(window.history.state, '', cleanUrl);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setSystemReducedMotion(preference.matches);
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace(/^#/, '');
    if (id === 'personaliza' || id === 'selector') {
      navigate(experiencesHref, { replace: true });
      return;
    }

    let userScrolled = false;
    const markUserScroll = () => {
      userScrolled = true;
    };
    window.addEventListener('wheel', markUserScroll, { passive: true, once: true });
    window.addEventListener('touchmove', markUserScroll, { passive: true, once: true });

    const alignTarget = () => {
      if (userScrolled) return;
      const targetId = id === 'aurevia-social' ? 'social' : id;
      const el = document.getElementById(targetId);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (Math.abs(rect.top) > 96) {
        el.scrollIntoView({ behavior: 'instant', block: 'start' });
      }
    };

    navigateToCinematicScene(id);
    const t1 = window.setTimeout(alignTarget, 140);
    const t2 = window.setTimeout(alignTarget, 420);
    return () => {
      window.removeEventListener('wheel', markUserScroll);
      window.removeEventListener('touchmove', markUserScroll);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [location.hash, experiencesHref, navigate]);

  const handleToggleMotion = useCallback(() => {
    setReduceMotion((v) => !v);
  }, []);

  return (
    <div data-aurevia-motion={reducedMotion ? 'reduced' : 'full'} className="relative min-h-screen bg-[#080808] text-[#FAF7F2] selection:bg-[#B99A65]/30 selection:text-[#FAF7F2]">
      <a href="#contenido-comercial" className="sr-only z-[60] focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:bg-[#FAF7F2] focus:px-4 focus:py-3 focus:text-[#342D27]">
        Ir al contenido
      </a>
      {/* Grano analógico ligero en pantalla */}
      <div
        aria-hidden="true"
        className="an-film-grain pointer-events-none fixed inset-0 z-30 opacity-[0.03] mix-blend-screen"
      />

      {/* Sonda opcional de rendimiento verificable (?perf=1) */}
      {perfEnabled && (
        <aside
          id="aurevia-perf-hud"
          aria-label="Métricas Web Vitals"
          className="fixed top-16 left-4 z-50 border border-[#B99A65]/55 bg-[#080808]/94 px-3.5 py-2 font-mono text-[11px] text-[#FAF7F2]"
        >
          LCP:{vitals.lcpMs ?? 'pending'}ms | CLS:{vitals.cls} | INP:{vitals.inpMs ?? 0}ms
        </aside>
      )}

      <CinematicNavHeader
        reducedMotion={reducedMotion}
        systemReducedMotion={systemReducedMotion}
        onToggleMotion={handleToggleMotion}
        whatsappUrl={SIGNATURE_DEMO.contact}
      />

      <AureviaMotionProvider reducedMotion={reducedMotion}>
        <main id="contenido-comercial" tabIndex={-1}>
        {/* ESCENA 01 — APERTURA AUREVIA */}
        <CinematicHero reducedMotion={reducedMotion} />

        {/* ESCENA 02 — EL ARTE DE CELEBRAR (Galería 3D integrada sin controles técnicos) */}
        <AureviaImmersiveGallery
          id="celebraciones"
          reducedMotion={reducedMotion}
          showCategoryShortcuts={false}
          demoHref={appendReturnTo(SIGNATURE_DEMO.invitation, '/#celebraciones')}
        />

        <Scene04BeforeDuringAfter reducedMotion={reducedMotion} />

        {/* ESCENA 04 — ANTES DE CELEBRAR (Luz Marfil Editorial · RSVP conectado) */}
        <RSVPExperience
          reducedMotion={reducedMotion}
          demoPortalHref={appendReturnTo(SIGNATURE_DEMO.rsvp, '/#antes')}
          honoreeName={SIGNATURE_DEMO.event.coupleOrHonoree}
        />

        {/* ESCENA 05 — AUREVIA SOCIAL */}
        <AureviaSocialImmersiveExperience
          category={selectedCategory}
          reducedMotion={reducedMotion}
        />

        {/* ESCENA 06 — AUREVIA PLAY */}
        <PlayExperience reducedMotion={reducedMotion} />

        {/* ESCENA 07 — AUREVIA LIVE (Expansión protagonista Celular -> Pantalla 16:9) */}
        <LiveExperience
          reducedMotion={reducedMotion}
          screenRoute={appendReturnTo(SIGNATURE_DEMO.live, '/#live')}
        />

        {/* ESCENA 08 — DESPUÉS DE CELEBRAR (Luz Emocional Marfil & Perla) */}
        <MemoriesExperience
          reducedMotion={reducedMotion}
          galleryHref={appendReturnTo(SIGNATURE_DEMO.gallery, '/#recuerdos')}
        />

        {/* ESCENA 12 — PLANES OFICIALES EDITORIALES ($60.000 · $120.000 · $180.000 COP) */}
        <EditorialPlans
          journey={journey}
          signatureDemoHref={appendReturnTo(SIGNATURE_DEMO.invitation, '/#planes')}
        />

        {/* ESCENA 13 — CIERRE CINEMATOGRÁFICO (Celebra de otra manera.) */}
        <CinematicFooter
          signatureDemoHref={appendReturnTo(SIGNATURE_DEMO.invitation, '/')}
          whatsappUrl={SIGNATURE_DEMO.contact}
          reducedMotion={reducedMotion}
        />
      </main>
      </AureviaMotionProvider>
    </div>
  );
}
