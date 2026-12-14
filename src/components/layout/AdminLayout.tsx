import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Briefcase,
  HardDrive,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthContext';
import { usePageSeo } from '@/lib/seo';

const ADMIN_THEME_KEY = 'aurevia_admin_theme';
const ADMIN_SIDEBAR_KEY = 'aurevia_admin_sidebar_collapsed';

const NAV_GROUPS = [
  {
    group: 'Eventos',
    items: [
      { to: '/admin', label: 'Mis celebraciones', icon: LayoutDashboard, exact: true },
      { to: '/admin/events/new', label: 'Crear celebración', icon: PlusCircle, exact: true },
    ],
  },
  {
    group: 'CRM y Creación',
    items: [
      { to: '/admin/commercial', label: 'CRM Comercial', icon: Briefcase, exact: false },
      { to: '/local/studio', label: 'Studio Local', icon: Sparkles, exact: false },
    ],
  },
  {
    group: 'Configuración',
    items: [
      { to: '/admin/storage', label: 'Almacenamiento', icon: HardDrive, exact: false },
      { to: '/admin/help', label: 'Ayuda', icon: HelpCircle, exact: false },
    ],
  },
] as const;

export function AdminLayout({ children }: { children: ReactNode }) {
  const { profile, user, signOut } = useAuth();
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ADMIN_SIDEBAR_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem(ADMIN_THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_THEME_KEY, theme);
    } catch {
      // noop
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_SIDEBAR_KEY, collapsed ? '1' : '0');
    } catch {
      // noop
    }
  }, [collapsed]);

  usePageSeo({ title: 'AUREVIA Admin · Gestión y Studio', noindex: true });

  const isNavActive = (to: string, exact: boolean) =>
    exact ? location.pathname === to : location.pathname.startsWith(to);

  const renderNavLinks = (isCollapsed: boolean, onNavigate?: () => void) => (
    <div className="space-y-5">
      {NAV_GROUPS.map((section) => (
        <div key={section.group}>
          {!isCollapsed && (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--adm-sidebar-muted)]">
              {section.group}
            </p>
          )}
          <div className="space-y-1">
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.to, item.exact);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  title={isCollapsed ? item.label : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isCollapsed ? 'justify-center px-2' : ''
                  } ${
                    active
                      ? 'bg-[#2E323B] text-[#FFFFFF] ring-1 ring-[#C5A572]/45'
                      : 'text-[var(--adm-sidebar-muted)] hover:bg-[#2A2D35] hover:text-[#FFFFFF]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? 'text-[#C5A572]' : 'text-[#9CA3AF]'}`}
                    aria-hidden="true"
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div
      data-admin-theme={theme}
      className="aurevia-admin-shell flex min-h-screen w-full"
    >
      {/* Menú lateral grafito (escritorio) */}
      <aside
        className={`hidden shrink-0 flex-col justify-between border-r border-[var(--adm-sidebar-border)] bg-[var(--adm-sidebar)] text-[var(--adm-sidebar-text)] transition-[width] duration-200 lg:flex ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div>
          <div className="flex h-16 items-center justify-between border-b border-[var(--adm-sidebar-border)] px-4">
            <Link to="/admin" className="flex items-center gap-2.5 overflow-hidden">
              <AureviaLogo variant="light" size="sm" />
              {!collapsed && (
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5A572]">
                  Admin
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
              title={collapsed ? 'Expandir menú' : 'Contraer menú'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#9CA3AF] hover:bg-[#2A2D35] hover:text-white"
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>

          <nav aria-label="Navegación administrativa" className="p-3">
            {renderNavLinks(collapsed)}
          </nav>
        </div>

        <div className="border-t border-[var(--adm-sidebar-border)] p-3">
          {!collapsed && (
            <div className="mb-2.5 px-2">
              <p className="truncate text-xs font-semibold text-[#F3F4F6]">
                {profile?.full_name || 'Administrador'}
              </p>
              <p className="truncate text-[11px] text-[#9CA3AF]">{user?.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            title="Cerrar sesión"
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#D1D5DB] hover:bg-[#2A2D35] hover:text-white ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0 text-[#C5A572]" />
            {!collapsed && <span>Cerrar sesión</span>}
          </button>
        </div>
      </aside>

      {/* Columna principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--adm-border)] bg-[var(--adm-surface)] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label={mobileNavOpen ? 'Cerrar menú' : 'Abrir menú'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-text)] lg:hidden"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <AureviaLogo variant={theme === 'dark' ? 'light' : 'dark'} size="sm" />
            </div>
            <span className="hidden text-xs font-medium text-[var(--adm-text-secondary)] lg:inline">
              Espacio operativo de Aurevia
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? 'Activar modo oscuro grafito' : 'Activar modo claro profesional'}
              title={theme === 'light' ? 'Modo oscuro' : 'Modo claro'}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 text-xs font-medium text-[var(--adm-text)] hover:border-[var(--adm-champagne)]"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-[var(--adm-champagne-strong)]" />
                  <span className="hidden sm:inline">Oscuro</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-[var(--adm-champagne)]" />
                  <span className="hidden sm:inline">Claro</span>
                </>
              )}
            </button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void signOut()}
              className="lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Salir</span>
            </Button>
          </div>
        </header>

        {/* Menú móvil / tablet */}
        {mobileNavOpen && (
          <nav
            aria-label="Menú móvil administrativo"
            className="border-b border-[var(--adm-sidebar-border)] bg-[var(--adm-sidebar)] p-4 text-[var(--adm-sidebar-text)] lg:hidden"
          >
            {renderNavLinks(false, () => setMobileNavOpen(false))}
          </nav>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
