import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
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
const DemoFrameStudioPage = lazy(() =>
  import('@/features/photo-live/pages/DemoFrameStudioPage').then((m) => ({
    default: m.DemoFrameStudioPage,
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
const PublicEventGatePage = lazy(() =>
  import('@/features/public/PublicEventGatePage').then((m) => ({ default: m.PublicEventGatePage })),
);
const ReceptionCheckInPage = lazy(() =>
  import('@/features/checkin/pages/ReceptionCheckInPage').then((m) => ({
    default: m.ReceptionCheckInPage,
  })),
);
const MemoriesPortalPage = lazy(() =>
  import('@/features/memories/pages/MemoriesPortalPage').then((m) => ({
    default: m.MemoriesPortalPage,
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
const PlayPortalPage = lazy(() =>
  import('@/features/play/pages/PlayPortalPage').then((m) => ({ default: m.PlayPortalPage })),
);
const EventRankingPage = lazy(() =>
  import('@/features/play/pages/EventRankingPage').then((m) => ({ default: m.EventRankingPage })),
);
const AdminPlayHubPage = lazy(() =>
  import('@/features/play/pages/AdminPlayHubPage').then((m) => ({ default: m.AdminPlayHubPage })),
);
const AdminPlayActivityPage = lazy(() =>
  import('@/features/play/pages/AdminPlayActivityPage').then((m) => ({
    default: m.AdminPlayActivityPage,
  })),
);
const AdminPlayRankingPage = lazy(() =>
  import('@/features/play/pages/AdminPlayRankingPage').then((m) => ({
    default: m.AdminPlayRankingPage,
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
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#B99A61] border-t-[#193B32]" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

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
        <DemoEventPortalPage forcedSlug="boda-valeria-alejandro" />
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
    path: '/xv',
    element: (
      <RouteLoader>
        <DemoEventPortalPage forcedSlug="xv-isabella" />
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
        <DemoEventPortalPage forcedSlug="cumpleanos-golden-night" />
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
    element: (
      <RouteLoader>
        <DemoFrameStudioPage />
      </RouteLoader>
    ),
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
        <PlayV2GuestPortal />
      </RouteLoader>
    ),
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
        <DemoEventPortalPage forcedSlug="graduacion-valentina" planCode="experience" />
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
        element: (
          <RouteLoader>
            <AdminPlayHubPage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/events/:eventId/play/ranking',
        element: (
          <RouteLoader>
            <AdminPlayRankingPage />
          </RouteLoader>
        ),
      },
      {
        path: '/admin/events/:eventId/play/:activityId',
        element: (
          <RouteLoader>
            <AdminPlayActivityPage />
          </RouteLoader>
        ),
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
        <MemoriesPortalPage initialTab="upload" />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/camara',
    element: (
      <RouteLoader>
        <MemoriesPortalPage initialTab="camera" />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/gallery',
    element: (
      <RouteLoader>
        <MemoriesPortalPage initialTab="gallery" />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/messages',
    element: (
      <RouteLoader>
        <MemoriesPortalPage initialTab="messages" />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/play',
    element: (
      <RouteLoader>
        <PlayPortalPage />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/play/:activityId',
    element: (
      <RouteLoader>
        <PlayPortalPage />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/ranking',
    element: (
      <RouteLoader>
        <EventRankingPage />
      </RouteLoader>
    ),
  },
  {
    path: '/e/:slug/dj',
    element: (
      <RouteLoader>
        <PlayPortalPage forceDjMode />
      </RouteLoader>
    ),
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
        <MemoriesPortalPage initialTab="upload" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/camara',
    element: (
      <RouteLoader>
        <MemoriesPortalPage initialTab="camera" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/cabina',
    element: (
      <RouteLoader>
        <MemoriesPortalPage initialTab="camera" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/galeria',
    element: (
      <RouteLoader>
        <MemoriesPortalPage initialTab="gallery" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/recuerdos',
    element: (
      <RouteLoader>
        <MemoriesPortalPage initialTab="messages" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/dedicatorias',
    element: (
      <RouteLoader>
        <MemoriesPortalPage initialTab="messages" />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/juegos',
    element: (
      <RouteLoader>
        <PlayPortalPage />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/musica',
    element: (
      <RouteLoader>
        <PlayPortalPage forceDjMode />
      </RouteLoader>
    ),
  },
  {
    path: '/:slug/ranking',
    element: (
      <RouteLoader>
        <EventRankingPage />
      </RouteLoader>
    ),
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
