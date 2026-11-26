import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Briefcase, Crown, HardDrive, HelpCircle, LayoutDashboard, LogOut, PlusCircle } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { usePageSeo } from '@/lib/seo';

export function AdminLayout({ children }: { children: ReactNode }) {
  const { profile, user, signOut } = useAuth();
  const location = useLocation();
  usePageSeo({ title: 'AUREVIA Studio · Administración', noindex: true });

  return (
    <div className="min-h-screen bg-ivory text-graphite">
      <header className="sticky top-0 z-40 border-b border-champagne/30 bg-emeraldDeep text-ivory shadow-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/admin" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-champagne/60 bg-emeraldDeep-soft text-champagne">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-[0.18em] text-ivory">
                AUREVIA
              </span>
              <span className="block text-[9px] uppercase tracking-[0.22em] text-champagne">
                Multi-Event Studio
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 sm:flex">
            <Link
              to="/admin"
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                location.pathname === '/admin'
                  ? 'bg-champagne text-emeraldDeep-dark'
                  : 'text-ivory/85 hover:bg-emeraldDeep-soft'
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Eventos
            </Link>
            <Link
              to="/admin/events/new"
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                location.pathname === '/admin/events/new'
                  ? 'bg-champagne text-emeraldDeep-dark'
                  : 'text-ivory/85 hover:bg-emeraldDeep-soft'
              }`}
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Nuevo Evento
            </Link>
            <Link
              to="/admin/commercial"
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                location.pathname === '/admin/commercial'
                  ? 'bg-champagne text-emeraldDeep-dark'
                  : 'text-ivory/85 hover:bg-emeraldDeep-soft'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              Comercial &amp; CRM
            </Link>
            <Link
              to="/admin/storage"
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                location.pathname === '/admin/storage'
                  ? 'bg-champagne text-emeraldDeep-dark'
                  : 'text-ivory/85 hover:bg-emeraldDeep-soft'
              }`}
            >
              <HardDrive className="h-3.5 w-3.5" />
              Storage
            </Link>
            <Link
              to="/admin/help"
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                location.pathname === '/admin/help'
                  ? 'bg-champagne text-emeraldDeep-dark'
                  : 'text-ivory/85 hover:bg-emeraldDeep-soft'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Ayuda
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden text-right md:block">
              <p className="text-xs font-semibold text-ivory">
                {profile?.full_name || 'Organizador'}
              </p>
              <p className="text-[10px] text-champagne-light/80">{user?.email}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void signOut()}
              className="border border-champagne/40 text-ivory hover:bg-emeraldDeep-soft"
              title="Cerrar sesión"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
