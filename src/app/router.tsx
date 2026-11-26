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
    ],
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
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
