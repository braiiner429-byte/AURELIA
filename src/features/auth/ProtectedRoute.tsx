import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';

export function ProtectedRoute() {
  const { isLoading, isAdminAuthorized } = useAuth();
  const location = useLocation();

  if (!isSupabaseConfigured) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-champagne border-t-emeraldDeep" />
          <p className="text-xs font-semibold uppercase tracking-widest text-emeraldDeep">
            Verificando sesión administrativa...
          </p>
        </div>
      </div>
    );
  }

  if (!isAdminAuthorized) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
