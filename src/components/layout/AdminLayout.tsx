import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Briefcase,
  HardDrive,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  X,
} from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthContext';
import { usePageSeo } from '@/lib/seo';

const STUDIO_NAV_ITEMS = [
  { to: '/admin', label: 'Mis celebraciones', icon: LayoutDashboard, exact: true },
  { to: '/admin/events/new', label: 'Crear celebración', icon: PlusCircle, exact: true },
  { to: '/admin/commercial', label: 'Gestión comercial', icon: Briefcase, exact: false },
  { to: '/admin/storage', label: 'Almacenamiento', icon: HardDrive, exact: false },
  { to: '/admin/help', label: 'Ayuda', icon: HelpCircle, exact: false },
] as const;

export function AdminLayout({ children }: { children: ReactNode }) {
  const { profile, user, signOut } = useAuth();
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  usePageSeo({ title: 'AUREVIA Studio · Administración', noindex: true });

  const isNavActive = (to: string, exact: boolean) =>
    exact ? location.pathname === to : location.pathname.startsWith(to);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#342D27]">
      <header className="sticky top-0 z-40 border-b border-[#E5D8C5] bg-[#FFFDFA]/94 text-[#342D27] shadow-[0_10px_28px_-18px_rgba(104,87,74,0.18)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/admin" className="flex items-center gap-2.5">
              <AureviaLogo variant="dark" size="sm" />
              <span className="hidden h-4 w-px bg-[#E5D8C5] sm:inline-block" aria-hidden="true" />
              <span className="hidden text-[10px] font-bold uppercase tracking-[0.2em] text-[#876637] sm:inline-block">
                Multi-Event Studio
              </span>
            </Link>
          </div>

          <nav aria-label="Navegación Studio" className="hidden items-center gap-1.5 lg:flex">
            {STUDIO_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.to, item.exact);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border border-[#B99A65] bg-[#EDE2D2] text-[#342D27] shadow-sm'
                      : 'border border-transparent text-[#68574A] hover:border-[#E5D8C5] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 text-[#876637]" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden text-right md:block">
              <p className="text-xs font-semibold text-[#342D27]">
                {profile?.full_name || 'Organizador'}
              </p>
              <p className="text-[10px] text-[#716457]">{user?.email}</p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void signOut()}
              title="Cerrar sesión"
            >
              <LogOut className="h-3.5 w-3.5 text-[#876637]" />
              <span className="hidden sm:inline">Salir</span>
            </Button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label={mobileNavOpen ? 'Cerrar menú Studio' : 'Abrir menú Studio'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5D8C5] bg-[#FFFDFA] text-[#68574A] transition hover:border-[#B99A65] lg:hidden"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Navegación móvil / tablet */}
        {mobileNavOpen && (
          <nav
            aria-label="Menú móvil Studio"
            className="border-t border-[#E5D8C5] bg-[#FAF7F2] px-4 py-3 lg:hidden"
          >
            <div className="mx-auto flex max-w-6xl flex-wrap gap-1.5">
              {STUDIO_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.to, item.exact);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileNavOpen(false)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border border-[#B99A65] bg-[#EDE2D2] text-[#342D27]'
                        : 'border border-[#E5D8C5] bg-[#FFFDFA] text-[#68574A]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-[#876637]" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
