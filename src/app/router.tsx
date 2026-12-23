import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, useLocation, useParams } from 'react-router-dom';
import { AureviaBrand } from '@/components/brand';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { HomePage } from '@/features/public/HomePage';

const LoginPage = lazy(() =>
  import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const DashboardPage = lazy(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const EventCreatePage = lazy(() =>
  import('@/features/events/pages/EventCreatePage').then((m) => ({ default: m.EventCreatePage })),
);
const EventDirectorPage = lazy(() =>
  import('@/features/events/pages/EventDirectorPage').then((m) => ({ default: m.EventDirectorPage })),
);
const EventPrivatePreviewPage = lazy(() =>
  import('@/features/events/pages/EventPrivatePreviewPage').then((m) => ({
    default: m.EventPrivatePreviewPage,
  })),
);
const DemoHubPage = lazy(() =>
  import('@/features/public/DemoHubPage').then((m) => ({ default: m.DemoHubPage })),
);
const DemoInvitationViewPage = lazy(() =>
  import('@/features/public/DemoInvitationViewPage').then((m) => ({
    default: m.DemoInvitationViewPage,
  })),
);
const BabyEmmaCodexPage = lazy(() => import('@/features/demo/signatureMotion/BabyEmmaCodexPage'));
const DemoEventPortalPage = lazy(() =>
  import('@/features/demo/DemoEventPortalPage').then((m) => ({
    default: m.DemoEventPortalPage,
  })),
);
const DemoBigScreenPage = lazy(() =>
  import('@/features/demo/DemoBigScreenPage').then((m) => ({
    default: m.DemoBigScreenPage,
  })),
);
const DemoInvitaXvGlamPage = lazy(() =>
  import('@/features/demo/DemoInvitaXvGlamPage').then((m) => ({
    default: m.DemoInvitaXvGlamPage,
  })),
);
const MotionLabPage = lazy(() =>
  import('@/features/demo/MotionLabPage').then((m) => ({
    default: m.MotionLabPage,
  })),
);
const OpeningsCollectionLabPage = lazy(() =>
  import('@/features/demo/OpeningsCollectionLabPage').then((m) => ({
    default: m.OpeningsCollectionLabPage,
  })),
);
const ArtisticThemeShowcasePage = lazy(() =>
  import('@/features/demo/ArtisticThemeShowcasePage').then((m) => ({
    default: m.ArtisticThemeShowcasePage,
  })),
);
const DemoImmersiveGalleryPage = lazy(() =>
  import('@/features/public/aurevia-next/DemoImmersiveGalleryPage').then((m) => ({
    default: m.DemoImmersiveGalleryPage,
  })),
);
const NewCategoriesShowroomPage = lazy(() =>
  import('@/features/demo/NewCategoriesShowroomPage').then((m) => ({
    default: m.NewCategoriesShowroomPage,
  })),
);
const PlayV2GuestPortal = lazy(() =>
  import('@/features/play-v2/pages/PlayV2GuestPortal').then((m) => ({
    default: m.PlayV2GuestPortal,
  })),
);
const PLAY_V2_PLATFORM_SLUGS = new Set([
  'valeria-alejandro',
  'boda-valeria-alejandro',
  'marble-signature',
  'xv-isabella',
  'cumpleanos-golden-night',
  'baby-shower-emma',
  'graduacion-valentina',
  'aurevia-business-summit-2027',
]);

function LegacyPlayV2Entry() {
  const { eventSlug } = useParams<{ eventSlug: string }>();
  if (eventSlug && (PLAY_V2_PLATFORM_SLUGS.has(eventSlug) || eventSlug.startsWith('local-'))) {
    return <PlayV2GuestPortal />;
  }
  return <Navigate to={`/play/${encodeURIComponent(eventSlug ?? '')}/individual`} replace />;
}
const PlayIndividualPage = lazy(() =>
  import('@/features/play-individual/PlayIndividualPage').then((m) => ({
    default: m.PlayIndividualPage,
  })),
);
const AureviaLivePage = lazy(() =>
  import('@/features/live/pages/AureviaLivePage').then((m) => ({ default: m.AureviaLivePage })),
);
function LegacyAutomaticLiveRedirect() {
  const { eventSlug = '' } = useParams<{ eventSlug: string }>();
  const { search, hash } = useLocation();
  return <Navigate to={`/live/${encodeURIComponent(eventSlug)}${search}${hash}`} replace />;
}
const PlayV2ControlPage = lazy(() =>
  import('@/features/play-v2/pages/PlayV2ControlPage').then((m) => ({
    default: m.PlayV2ControlPage,
  })),
);
const PlayV2TvPage = lazy(() =>
  import('@/features/play-v2/pages/PlayV2TvPage').then((m) => ({
    default: m.PlayV2TvPage,
  })),
);
const PlayV2LabPage = lazy(() =>
  import('@/features/play-v2/pages/PlayV2LabPage').then((m) => ({
    default: m.PlayV2LabPage,
  })),
);
const ClientCelebrationPortalPage = lazy(() =>
  import('@/features/play-v2/pages/ClientCelebrationPortalPage').then((m) => ({
    default: m.ClientCelebrationPortalPage,
  })),
);
const LocalStudioWorkspacePage = lazy(() =>
  import('@/features/play-v2/pages/LocalStudioWorkspacePage').then((m) => ({
    default: m.LocalStudioWorkspacePage,
  })),
);
const LocalInvitationPage = lazy(() =>
  import('@/features/play-v2/pages/LocalStudioWorkspacePage').then((m) => ({
    default: m.LocalInvitationPage,
  })),
);
const AureviaSocialPage = lazy(() =>
  import('@/features/social/pages/AureviaSocialPage').then((m) => ({
    default: m.AureviaSocialPage,
  })),
);
const PublicEventGatePage = lazy(() =>
  import('@/features/public/PublicEventGatePage').then((m) => ({ default: m.PublicEventGatePage })),
);
const ReceptionCheckInPage = lazy(() =>
  import('@/features/checkin/pages/ReceptionCheckInPage').then((m) => ({
    default: m.ReceptionCheckInPage,
  })),
);
const AdminMediaModerationPage = lazy(() =>
  import('@/features/memories/pages/AdminMediaModerationPage').then((m) => ({
    default: m.AdminMediaModerationPage,
  })),
);
const AdminMessagesModerationPage = lazy(() =>
  import('@/features/memories/pages/AdminMessagesModerationPage').then((m) => ({
    default: m.AdminMessagesModerationPage,
  })),
);
const AdminPrivateAlbumPage = lazy(() =>
  import('@/features/memories/pages/AdminPrivateAlbumPage').then((m) => ({
    default: m.AdminPrivateAlbumPage,
  })),
);
const AdminPrintablesPage = lazy(() =>
  import('@/features/memories/pages/AdminPrintablesPage').then((m) => ({
    default: m.AdminPrintablesPage,
  })),
);
const ScreenPairingPage = lazy(() =>
  import('@/features/live/pages/ScreenPairingPage').then((m) => ({ default: m.ScreenPairingPage })),
);
const BigScreenPage = lazy(() =>
  import('@/features/live/pages/BigScreenPage').then((m) => ({ default: m.BigScreenPage })),
);
const AdminLiveControlCenterPage = lazy(() =>
  import('@/features/live/pages/AdminLiveControlCenterPage').then((m) => ({
    default: m.AdminLiveControlCenterPage,
  })),
);
const AdminDemoExperiencePage = lazy(() =>
  import('@/features/demo/AdminDemoExperiencePage').then((m) => ({
    default: m.AdminDemoExperiencePage,
  })),
);
const DjAuxiliaryPanelPage = lazy(() =>
  import('@/features/live/pages/DjAuxiliaryPanelPage').then((m) => ({
    default: m.DjAuxiliaryPanelPage,
  })),
);
const AdminCommercialPage = lazy(() =>
  import('@/features/commercial/pages/AdminCommercialPage').then((m) => ({
    default: m.AdminCommercialPage,
  })),
);
const AdminStorageManagerPage = lazy(() =>
  import('@/features/admin/pages/AdminStorageManagerPage').then((m) => ({
    default: m.AdminStorageManagerPage,
  })),
);
const AdminHelpCenterPage = lazy(() =>
  import('@/features/admin/pages/AdminHelpCenterPage').then((m) => ({
    default: m.AdminHelpCenterPage,
  })),
);
const PrivacyPolicyPage = lazy(() =>
  import('@/features/commercial/pages/LegalPages').then((m) => ({ default: m.PrivacyPolicyPage })),
);
const TermsOfServicePage = lazy(() =>
  import('@/features/commercial/pages/LegalPages').then((m) => ({ default: m.TermsOfServicePage })),
);

function RouteLoader({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8F3]">
          <AureviaBrand variant="loader" tone="emerald" size="md" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

/**
 * Capa de compatibilidad histórica (Sección 4):
 * Redirige enlaces administrativos o públicos antiguos (Play V1) hacia la versión oficial
 * consolidada de Aurevia Play V2 sin duplicar portales ni exponer pantallas heredadas.
 */
function LegacyAdminPlayRedirect() {
  const { eventId } = useParams<{ eventId: string }>();
  return <Navigate to={eventId ? `/admin/events/${eventId}?tab=play` : '/admin'} replace />;
}

function LegacyGuestPlayRedirect({ tab }: { tab?: 'ranking' }) {
  const { slug } = useParams<{ slug: string }>();
  if (!slug) return <Navigate to="/" replace />;
  return <Navigate to={`/play/${slug}${tab === 'ranking' ? '?tab=ranking' : ''}`} replace />;
}

const socialMotionLabRoutes = import.meta.env.DEV ? (() => {
  const Page = lazy(() => import('@/features/public/aurevia-next/social-motion-lab/SocialMotionLabPage'));
  return [{ path: '/demo/social-motion-lab', element: <RouteLoader><Page /></RouteLoader> }];
})() : [];

export const router = createBrowserRouter([
  { path: '/', element: <HomePage /> },
  {
    path: '/privacidad',
    element: (
      <RouteLoader>
        <PrivacyPolicyPage />
      </RouteLoader>
    ),
  },
  {
    path: '/terminos',
    element: (
      <RouteLoader>
        <TermsOfServicePage />
      </RouteLoader>
    ),
  },
  {
    path: '/experiencias',
    element: (
      <RouteLoader>
        <DemoHubPage />
      </RouteLoader>
    ),
  },
  {
    path: '/boda',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="boda-valeria-alejandro" planCode="experience" />
      </RouteLoader>
    ),
  },
  {
    path: '/boda/invita',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="boda-valeria-alejandro" planCode="essential" />
      </RouteLoader>
    ),
  },
  {
    path: '/boda/recuerda',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="boda-valeria-alejandro" planCode="memories" />
      </RouteLoader>
    ),
  },
  {
    path: '/boda/recuerda/social',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="boda-valeria-alejandro" planCode="memories" initialExp="social" />
      </RouteLoader>
    ),
  },
  {
    path: '/boda/impresiona',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="boda-valeria-alejandro" planCode="signature" />
      </RouteLoader>
    ),
  },
  {
    path: '/boda/social',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="boda-valeria-alejandro" planCode="experience" initialExp="social" />
      </RouteLoader>
    ),
  },
  {
    path: '/boda/play',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="boda-valeria-alejandro" planCode="experience" initialExp="play" />
      </RouteLoader>
    ),
  },
  {
    path: '/boda/pantalla',
    element: (
      <RouteLoader>
        <DemoBigScreenPage forcedSlug="boda-valeria-alejandro" />
      </RouteLoader>
    ),
  },
  {
    path: '/marble',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="marble-signature" planCode="experience" />
      </RouteLoader>
    ),
  },
  {
    path: '/xv',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="xv-isabella" planCode="experience" />
      </RouteLoader>
    ),
  },
  {
    path: '/xv/invita',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="xv-isabella" planCode="essential" />
      </RouteLoader>
    ),
  },
  {
    path: '/xv/recuerda',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="xv-isabella" planCode="memories" />
      </RouteLoader>
    ),
  },
  {
    path: '/xv/recuerda/social',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="xv-isabella" planCode="memories" initialExp="social" />
      </RouteLoader>
    ),
  },
  {
    path: '/xv/impresiona',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="xv-isabella" planCode="signature" />
      </RouteLoader>
    ),
  },
  {
    path: '/xv/social',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="xv-isabella" planCode="experience" initialExp="social" />
      </RouteLoader>
    ),
  },
  {
    path: '/xv/play',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="xv-isabella" planCode="experience" initialExp="play" />
      </RouteLoader>
    ),
  },
  {
    path: '/xv/pantalla',
    element: (
      <RouteLoader>
        <DemoBigScreenPage forcedSlug="xv-isabella" />
      </RouteLoader>
    ),
  },
  {
    path: '/cumpleanos',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="cumpleanos-golden-night" planCode="signature" />
      </RouteLoader>
    ),
  },
  {
    path: '/cumpleanos/invita',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="cumpleanos-golden-night" planCode="essential" />
      </RouteLoader>
    ),
  },
  {
    path: '/cumpleanos/recuerda',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="cumpleanos-golden-night" planCode="memories" />
      </RouteLoader>
    ),
  },
  {
    path: '/cumpleanos/celebra',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="cumpleanos-golden-night" planCode="experience" />
      </RouteLoader>
    ),
  },
  {
    path: '/cumpleanos/celebra/play',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="cumpleanos-golden-night" planCode="experience" initialExp="play" />
      </RouteLoader>
    ),
  },
  {
    path: '/cumpleanos/social',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="cumpleanos-golden-night" planCode="signature" initialExp="social" />
      </RouteLoader>
    ),
  },
  {
    path: '/cumpleanos/play',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="cumpleanos-golden-night" planCode="signature" initialExp="play" />
      </RouteLoader>
    ),
  },
  {
    path: '/cumpleanos/pantalla',
    element: (
      <RouteLoader>
        <DemoBigScreenPage forcedSlug="cumpleanos-golden-night" />
      </RouteLoader>
    ),
  },
  {
    path: '/baby-shower',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="baby-shower-emma" planCode="memories" />
      </RouteLoader>
    ),
  },
  {
    path: '/baby-shower/invita',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="baby-shower-emma" planCode="essential" />
      </RouteLoader>
    ),
  },
  {
    path: '/baby-shower/celebra',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="baby-shower-emma" planCode="experience" />
      </RouteLoader>
    ),
  },
  {
    path: '/baby-shower/impresiona',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="baby-shower-emma" planCode="signature" />
      </RouteLoader>
    ),
  },
  {
    path: '/graduacion',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="graduacion-valentina" planCode="experience" />
      </RouteLoader>
    ),
  },
  {
    path: '/graduacion/invita',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="graduacion-valentina" planCode="essential" />
      </RouteLoader>
    ),
  },
  {
    path: '/graduacion/recuerda',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="graduacion-valentina" planCode="memories" />
      </RouteLoader>
    ),
  },
  {
    path: '/graduacion/impresiona',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="graduacion-valentina" planCode="signature" />
      </RouteLoader>
    ),
  },
  {
    path: '/graduacion/pantalla',
    element: (
      <RouteLoader>
        <DemoBigScreenPage forcedSlug="graduacion-valentina" />
      </RouteLoader>
    ),
  },
  {
    path: '/corporativo',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="aurevia-business-summit-2027" planCode="signature" />
      </RouteLoader>
    ),
  },
  {
    path: '/corporativo/invita',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="aurevia-business-summit-2027" planCode="essential" />
      </RouteLoader>
    ),
  },
  {
    path: '/corporativo/recuerda',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="aurevia-business-summit-2027" planCode="memories" />
      </RouteLoader>
    ),
  },
  {
    path: '/corporativo/celebra',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="aurevia-business-summit-2027" planCode="experience" />
      </RouteLoader>
    ),
  },
  {
    path: '/corporativo/pantalla',
    element: (
      <RouteLoader>
        <DemoBigScreenPage forcedSlug="aurevia-business-summit-2027" />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/invita',
    element: (
      <RouteLoader>
        <DemoInvitaXvGlamPage />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/invita/xv-glam',
    element: (
      <RouteLoader>
        <DemoInvitaXvGlamPage />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/recuerda',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="boda-valeria-alejandro" planCode="memories" />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/celebra',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="xv-isabella" planCode="experience" />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/impresiona',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="cumpleanos-golden-night" planCode="signature" />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/impresiona/pantalla',
    element: (
      <RouteLoader>
        <DemoBigScreenPage forcedSlug="cumpleanos-golden-night" />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/marcos-studio',
    element: <Navigate to="/experiencias" replace />,
  },
  {
    path: '/demo/templates/new-categories',
    element: (
      <RouteLoader>
        <NewCategoriesShowroomPage defaultCategory="all" />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/live',
    element: (
      <RouteLoader>
        <DemoBigScreenPage forcedSlug="boda-valeria-alejandro" />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/play',
    element: (
      <RouteLoader>
        <PlayV2GuestPortal />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/play/control',
    element: (
      <RouteLoader>
        <PlayV2ControlPage />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/play/tv',
    element: (
      <RouteLoader>
        <PlayV2TvPage />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/play/lab',
    element: (
      <RouteLoader>
        <PlayV2LabPage />
      </RouteLoader>
    ),
  },
  /* ── Ecosistema Real Aurevia Play V2 & Entorno Local Aislado (Fases 1–12) ── */
  {
    path: '/local/studio',
    element: (
      <RouteLoader>
        <LocalStudioWorkspacePage />
      </RouteLoader>
    ),
  },
  {
    path: '/local/studio/:eventId',
    element: (
      <RouteLoader>
        <LocalStudioWorkspacePage />
      </RouteLoader>
    ),
  },
  {
    path: '/local/invitacion/:eventSlug',
    element: (
      <RouteLoader>
        <LocalInvitationPage />
      </RouteLoader>
    ),
  },
  {
    path: '/mi-celebracion/:eventSlug',
    element: (
      <RouteLoader>
        <ClientCelebrationPortalPage />
      </RouteLoader>
    ),
  },
  {
    path: '/play/:eventSlug',
    element: (
      <RouteLoader>
        <LegacyPlayV2Entry />
      </RouteLoader>
    ),
  },
  {
    path: '/play/:eventSlug/individual',
    element: <RouteLoader><PlayIndividualPage /></RouteLoader>,
  },
  {
    path: '/play/:eventSlug/individual/live',
    element: <RouteLoader><LegacyAutomaticLiveRedirect /></RouteLoader>,
  },
  {
    path: '/live/:eventSlug',
    element: <RouteLoader><AureviaLivePage /></RouteLoader>,
  },
  {
    path: '/play/:eventSlug/control',
    element: (
      <RouteLoader>
        <PlayV2ControlPage />
      </RouteLoader>
    ),
  },
  {
    path: '/play/:eventSlug/tv',
    element: (
      <RouteLoader>
        <PlayV2TvPage />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/baby-emma-codex',
    element: <RouteLoader><BabyEmmaCodexPage /></RouteLoader>,
  },
  {
    path: '/demo/baby-shower',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="baby-shower-emma" planCode="memories" />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/graduacion',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="graduacion-valentina" />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/graduacion/pantalla',
    element: (
      <RouteLoader>
        <DemoBigScreenPage forcedSlug="graduacion-valentina" />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/corporativo',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="aurevia-business-summit-2027" planCode="signature" />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/corporativo/pantalla',
    element: (
      <RouteLoader>
        <DemoBigScreenPage forcedSlug="aurevia-business-summit-2027" />
      </RouteLoader>
    ),
  },
  ...socialMotionLabRoutes,
  {
    path: '/demo/immersive-gallery',
    element: (
      <RouteLoader>
        <DemoImmersiveGalleryPage />
      </RouteLoader>
    ),
  },
  {
    path: '/demo',
    element: (
      <RouteLoader>
        <DemoHubPage />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/preview/:templateId',
    element: (
      <RouteLoader>
        <DemoInvitationViewPage />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/motion-lab',
    element: (
      <RouteLoader>
        <MotionLabPage />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/openings',
    element: (
      <RouteLoader>
        <OpeningsCollectionLabPage />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/experimental/marble-signature',
    element: <Navigate to="/demo/marble-signature" replace />,
  },
  {
    path: '/demo/tema/:themeId',
    element: (
      <RouteLoader>
        <ArtisticThemeShowcasePage />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/:demoSlug',
    element: (
      <RouteLoader>
        <DemoEventPortalPage />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/:demoSlug/screen',
    element: (
      <RouteLoader>
        <DemoBigScreenPage />
      </RouteLoader>
    ),
  },
  {
    path: '/admin/login',
    element: (
      <RouteLoader>
        <LoginPage />
      </RouteLoader>
    ),
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/admin',
        element: (
          <RouteLoader>
            <DashboardPage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/demo-experience',
        element: (
          <RouteLoader>
            <AdminDemoExperiencePage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/commercial',
        element: (
          <RouteLoader>
            <AdminCommercialPage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/storage',
        element: (
          <RouteLoader>
            <AdminStorageManagerPage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/help',
        element: (
          <RouteLoader>
            <AdminHelpCenterPage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/events/new',
        element: (
          <RouteLoader>
            <EventCreatePage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/events/:eventId',
        element: (
          <RouteLoader>
            <EventDirectorPage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/events/:eventId/preview',
        element: (
          <RouteLoader>
            <EventPrivatePreviewPage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/events/:eventId/checkin',
        element: (
          <RouteLoader>
            <ReceptionCheckInPage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/events/:eventId/media',
        element: (
          <RouteLoader>
            <AdminMediaModerationPage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/events/:eventId/messages',
        element: (
          <RouteLoader>
            <AdminMessagesModerationPage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/events/:eventId/album',
        element: (
          <RouteLoader>
            <AdminPrivateAlbumPage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/events/:eventId/printables',
        element: (
          <RouteLoader>
            <AdminPrintablesPage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/events/:eventId/play',
        element: <LegacyAdminPlayRedirect />,
      },
      {
        path: '/admin/events/:eventId/play/ranking',
        element: <LegacyAdminPlayRedirect />,
      },
      {
        path: '/admin/events/:eventId/play/:activityId',
        element: <LegacyAdminPlayRedirect />,
      },
      {
        path: '/admin/events/:eventId/live',
        element: (
          <RouteLoader>
            <AdminLiveControlCenterPage />
          </RouteLoader>
        ),
      },
    ],
  },
  {
    path: '/screen',
    element: (
      <RouteLoader>
        <ScreenPairingPage />
      </RouteLoader>
    ),
  },
  {
    path: '/screen/:slug',
    element: (
      <RouteLoader>
        <BigScreenPage />
      </RouteLoader>
    ),
  },
  {
    path: '/demo/social',
    element: (
      <RouteLoader>
        <AureviaSocialPage />
      </RouteLoader>
    ),
  },
  {
    path: '/social/:eventSlug',
    element: (
      <RouteLoader>
        <AureviaSocialPage />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug',
    element: (
      <RouteLoader>
        <PublicEventGatePage />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/memories',
    element: (
      <RouteLoader>
        <AureviaSocialPage initialTab="inicio" />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/camara',
    element: (
      <RouteLoader>
        <AureviaSocialPage initialTab="camara" />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/gallery',
    element: (
      <RouteLoader>
        <AureviaSocialPage initialTab="galeria" />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/galeria',
    element: (
      <RouteLoader>
        <AureviaSocialPage initialTab="galeria" />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/messages',
    element: (
      <RouteLoader>
        <AureviaSocialPage initialTab="mensajes" />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/dedicatorias',
    element: (
      <RouteLoader>
        <AureviaSocialPage initialTab="mensajes" />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/play',
    element: <LegacyGuestPlayRedirect />,
  },
  {
    path: '/e/:slug/play/:activityId',
    element: <LegacyGuestPlayRedirect />,
  },
  {
    path: '/e/:slug/ranking',
    element: <LegacyGuestPlayRedirect tab="ranking" />,
  },
  {
    path: '/e/:slug/dj',
    element: <LegacyGuestPlayRedirect />,
  },
  {
    path: '/e/:slug/dj-live',
    element: (
      <RouteLoader>
        <DjAuxiliaryPanelPage />
      </RouteLoader>
    ),
  },
  /* ── Rutas amigables cortas (Premium Links) ── */
  {
    path: '/:slug',
    element: (
      <RouteLoader>
        <PublicEventGatePage />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/confirmar',
    element: (
      <RouteLoader>
        <PublicEventGatePage initialFocus="rsvp" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/mesa',
    element: (
      <RouteLoader>
        <PublicEventGatePage initialFocus="table" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/fotos',
    element: (
      <RouteLoader>
        <AureviaSocialPage initialTab="inicio" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/camara',
    element: (
      <RouteLoader>
        <AureviaSocialPage initialTab="camara" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/cabina',
    element: (
      <RouteLoader>
        <AureviaSocialPage initialTab="camara" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/galeria',
    element: (
      <RouteLoader>
        <AureviaSocialPage initialTab="galeria" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/recuerdos',
    element: (
      <RouteLoader>
        <AureviaSocialPage initialTab="mensajes" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/dedicatorias',
    element: (
      <RouteLoader>
        <AureviaSocialPage initialTab="mensajes" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/juegos',
    element: <LegacyGuestPlayRedirect />,
  },
  {
    path: '/:slug/musica',
    element: <LegacyGuestPlayRedirect />,
  },
  {
    path: '/:slug/ranking',
    element: <LegacyGuestPlayRedirect tab="ranking" />,
  },
  {
    path: '/:slug/pantalla',
    element: (
      <RouteLoader>
        <BigScreenPage />
      </RouteLoader>
    ),
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
