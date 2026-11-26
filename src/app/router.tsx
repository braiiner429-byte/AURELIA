import { createBrowserRouter, Navigate } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { EventCreatePage } from '@/features/events/pages/EventCreatePage';
import { EventDirectorPage } from '@/features/events/pages/EventDirectorPage';
import { EventPrivatePreviewPage } from '@/features/events/pages/EventPrivatePreviewPage';
import { HomePage } from '@/features/public/HomePage';
import { PublicEventGatePage } from '@/features/public/PublicEventGatePage';
import { ReceptionCheckInPage } from '@/features/checkin/pages/ReceptionCheckInPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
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
    ],
  },
  {
    path: '/e/:slug',
    element: <PublicEventGatePage />,
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
