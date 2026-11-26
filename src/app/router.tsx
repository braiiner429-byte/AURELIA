import { createBrowserRouter, Navigate } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { EventCreatePage } from '@/features/events/pages/EventCreatePage';
import { EventDirectorPage } from '@/features/events/pages/EventDirectorPage';
import { EventPrivatePreviewPage } from '@/features/events/pages/EventPrivatePreviewPage';
import { HomePage } from '@/features/public/HomePage';
import { DemoHubPage } from '@/features/public/DemoHubPage';
import { DemoInvitationViewPage } from '@/features/public/DemoInvitationViewPage';
import { PublicEventGatePage } from '@/features/public/PublicEventGatePage';
import { ReceptionCheckInPage } from '@/features/checkin/pages/ReceptionCheckInPage';
import { MemoriesPortalPage } from '@/features/memories/pages/MemoriesPortalPage';
import { AdminMediaModerationPage } from '@/features/memories/pages/AdminMediaModerationPage';
import { AdminMessagesModerationPage } from '@/features/memories/pages/AdminMessagesModerationPage';
import { AdminPrivateAlbumPage } from '@/features/memories/pages/AdminPrivateAlbumPage';
import { AdminPrintablesPage } from '@/features/memories/pages/AdminPrintablesPage';
import { PlayPortalPage } from '@/features/play/pages/PlayPortalPage';
import { EventRankingPage } from '@/features/play/pages/EventRankingPage';
import { AdminPlayHubPage } from '@/features/play/pages/AdminPlayHubPage';
import { AdminPlayActivityPage } from '@/features/play/pages/AdminPlayActivityPage';
import { AdminPlayRankingPage } from '@/features/play/pages/AdminPlayRankingPage';
import { ScreenPairingPage } from '@/features/live/pages/ScreenPairingPage';
import { BigScreenPage } from '@/features/live/pages/BigScreenPage';
import { AdminLiveControlCenterPage } from '@/features/live/pages/AdminLiveControlCenterPage';
import { DjAuxiliaryPanelPage } from '@/features/live/pages/DjAuxiliaryPanelPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/demo',
    element: <DemoHubPage />,
  },
  {
    path: '/demo/preview/:templateId',
    element: <DemoInvitationViewPage />,
  },
  {
    path: '/admin/login',
    element: <LoginPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/admin',
        element: <DashboardPage />,
      },
      {
        path: '/admin/events/new',
        element: <EventCreatePage />,
      },
      {
        path: '/admin/events/:eventId',
        element: <EventDirectorPage />,
      },
      {
        path: '/admin/events/:eventId/preview',
        element: <EventPrivatePreviewPage />,
      },
      {
        path: '/admin/events/:eventId/checkin',
        element: <ReceptionCheckInPage />,
      },
      {
        path: '/admin/events/:eventId/media',
        element: <AdminMediaModerationPage />,
      },
      {
        path: '/admin/events/:eventId/messages',
        element: <AdminMessagesModerationPage />,
      },
      {
        path: '/admin/events/:eventId/album',
        element: <AdminPrivateAlbumPage />,
      },
      {
        path: '/admin/events/:eventId/printables',
        element: <AdminPrintablesPage />,
      },
      {
        path: '/admin/events/:eventId/play',
        element: <AdminPlayHubPage />,
      },
      {
        path: '/admin/events/:eventId/play/ranking',
        element: <AdminPlayRankingPage />,
      },
      {
        path: '/admin/events/:eventId/play/:activityId',
        element: <AdminPlayActivityPage />,
      },
      {
        path: '/admin/events/:eventId/live',
        element: <AdminLiveControlCenterPage />,
      },
    ],
  },
  {
    path: '/screen',
    element: <ScreenPairingPage />,
  },
  {
    path: '/screen/:slug',
    element: <BigScreenPage />,
  },
  {
    path: '/e/:slug',
    element: <PublicEventGatePage />,
  },
  {
    path: '/e/:slug/memories',
    element: <MemoriesPortalPage initialTab="upload" />,
  },
  {
    path: '/e/:slug/gallery',
    element: <MemoriesPortalPage initialTab="gallery" />,
  },
  {
    path: '/e/:slug/messages',
    element: <MemoriesPortalPage initialTab="messages" />,
  },
  {
    path: '/e/:slug/play',
    element: <PlayPortalPage />,
  },
  {
    path: '/e/:slug/play/:activityId',
    element: <PlayPortalPage />,
  },
  {
    path: '/e/:slug/ranking',
    element: <EventRankingPage />,
  },
  {
    path: '/e/:slug/dj',
    element: <PlayPortalPage forceDjMode />,
  },
  {
    path: '/e/:slug/dj-live',
    element: <DjAuxiliaryPanelPage />,
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
