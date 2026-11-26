import { RouterProvider } from 'react-router-dom';
import { MotionPreferencesProvider } from '@/components/cinematic/MotionContext';
import { AppProviders } from './providers';
import { router } from './router';

export function App() {
  return (
    <AppProviders>
      <MotionPreferencesProvider>
        <RouterProvider router={router} />
      </MotionPreferencesProvider>
    </AppProviders>
  );
}
