import { Link } from 'react-router-dom';
import { Crown, Lock, Layers, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export function HomePage() {
  return (
    <div className="min-h-screen bg-ivory text-graphite">
      <header className="border-b border-champagne/30 bg-emeraldDeep text-ivory">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2.5">
            <Crown className="h-5 w-5 text-champagne" />
            <span className="font-display text-lg font-bold tracking-[0.2em]">AUREVIA</span>
          </div>
          <Link to="/admin/login">
            <Button variant="champagne" size="sm">
              Acceso Organizadores
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-14 sm:py-20">
        <div className="text-center">
          <span className="inline-block rounded-full border border-champagne/60 bg-champagne-light/50 px-4 py-1 text-[10px] font-bold uppercase tracking-[0.25em] text-emeraldDeep">
            Plataforma Multi-Evento · Fase 1
          </span>
          <h1 className="mt-4 font-serif text-4xl font-bold leading-tight text-emeraldDeep sm:text-6xl">
            Invitaciones Digitales &amp; Experiencias Interactivas
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-graphite-muted">
            Arquitectura única multi-evento con aislamiento estricto mediante Row Level Security (RLS), almacenamiento privado con URLs firmadas y panel administrativo centralizado.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/demo">
              <Button variant="champagne" size="lg" className="font-bold">
                Centro de Demostración (3 Invitaciones &amp; Memories)
              </Button>
            </Link>
            <Link to="/admin">
              <Button variant="primary" size="lg">
                Dashboard Administrativo
              </Button>
            </Link>
          </div>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-3">
          <Card className="p-6">
            <Layers className="mb-3 h-6 w-6 text-champagne-dark" />
            <h3 className="font-serif text-xl font-bold text-emeraldDeep">Única Base Multi-Tenant</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-graphite-muted">
              Cada evento cuenta con UUID, slug único, propietario, estado, tokens visuales y módulos habilitados.
            </p>
          </Card>
          <Card className="p-6">
            <ShieldCheck className="mb-3 h-6 w-6 text-champagne-dark" />
            <h3 className="font-serif text-xl font-bold text-emeraldDeep">Seguridad con RLS Real</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-graphite-muted">
              Aislamiento total por evento desde la primera migración y validación anónima de invitados en servidor.
            </p>
          </Card>
          <Card className="p-6">
            <Lock className="mb-3 h-6 w-6 text-champagne-dark" />
            <h3 className="font-serif text-xl font-bold text-emeraldDeep">Storage Privado</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-graphite-muted">
              Bucket privado <code className="font-mono">aurevia-private</code> protegido con URLs firmadas temporales.
            </p>
          </Card>
        </div>
      </main>
    </div>
  );
}
