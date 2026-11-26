import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Database, ExternalLink, HardDrive, HelpCircle, ShieldCheck } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card } from '@/components/ui/Card';

export function AdminHelpCenterPage() {
  return (
    <AdminLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emeraldDeep hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al Dashboard
          </Link>
          <h1 className="mt-1 flex items-center gap-2 font-serif text-3xl font-bold text-emeraldDeep">
            <HelpCircle className="h-6 w-6 text-champagne-dark" />
            Centro de Ayuda y Operación AUREVIA
          </h1>
          <p className="mt-1 text-xs text-graphite-muted">
            Documentación interna exclusiva para administradores autorizados. No contiene credenciales ni secretos.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-5 space-y-2">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-emeraldDeep">
              <BookOpen className="h-5 w-5 text-champagne-dark" />
              1. Flujo de Trabajo Comercial y Eventos
            </h2>
            <ol className="list-decimal space-y-1.5 pl-4 text-xs text-graphite-muted">
              <li>Registra el cliente y su orden en <strong>Comercial &amp; CRM</strong> (`/admin/commercial`).</li>
              <li>Crea el evento en <strong>Nuevo Evento</strong> (`/admin/events/new`) eligiendo plantilla (Luxury Classic, Royal Emerald o Golden Night).</li>
              <li>Activa el paquete contratado desde la orden para aplicar cuotas y módulos.</li>
              <li>Personaliza portada, cronograma y publica desde el <strong>Director del Evento</strong>.</li>
              <li>Carga invitados, genera enlaces `?t=` y asigna mesas antes de la celebración.</li>
            </ol>
          </Card>

          <Card className="p-5 space-y-2">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-emeraldDeep">
              <Database className="h-5 w-5 text-champagne-dark" />
              2. Arquitectura y Qué Pasa Si Apagas tu PC
            </h2>
            <p className="text-xs leading-relaxed text-graphite-muted">
              La aplicación publicada en <strong>Netlify</strong> y los datos/fotografías en <strong>Supabase</strong> funcionan 100% en la nube. Si apagas tu computador, tus invitados siguen viendo invitaciones, confirmando RSVP, subiendo fotos y jugando sin interrupción. Tu computador solo se requiere encendido si usas la URL local `192.168.80.28:5173` para pruebas privadas en Wi-Fi.
            </p>
          </Card>

          <Card className="p-5 space-y-2">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-emeraldDeep">
              <HardDrive className="h-5 w-5 text-champagne-dark" />
              3. Dónde se Guardan las Fotografías
            </h2>
            <p className="text-xs leading-relaxed text-graphite-muted">
              Todas las fotos de invitados se comprimen en el celular (máx. 1920 px) y se guardan de forma privada en el bucket <strong>aurevia-memories</strong> (original + miniatura WebP), nunca en carpetas públicas. Las portadas y logotipos del editor se guardan en el bucket privado <strong>aurevia-private</strong>. Puedes auditar cuotas y descargar ZIPs desde <strong>Storage Manager</strong> (`/admin/storage`).
            </p>
          </Card>

          <Card className="p-5 space-y-2">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-emeraldDeep">
              <ShieldCheck className="h-5 w-5 text-champagne-dark" />
              4. Respaldos y Solución de Problemas
            </h2>
            <ul className="list-disc space-y-1.5 pl-4 text-xs text-graphite-muted">
              <li><strong>Respaldo de código:</strong> GitHub (`braiiner429-byte/AURELIA`).</li>
              <li><strong>Respaldo de base de datos:</strong> En Supabase Plan Free no hay backups automáticos diarios; ejecuta periódicamente `npx supabase db dump` o exporta CSV/XLSX desde cada evento.</li>
              <li><strong>Si una pantalla gigante se desconecta:</strong> Conserva la última escena segura y se resincroniza al volver internet.</li>
              <li><strong>Si un proyecto Supabase Free se pausa tras 7 días sin uso:</strong> Ingresa al Dashboard de Supabase y pulsa <em>Restore project</em>.</li>
            </ul>
          </Card>
        </div>

        <Card className="p-5">
          <h2 className="font-serif text-xl font-bold text-emeraldDeep">
            Enlaces Directos a Servicios Conectados
          </h2>
          <div className="mt-3 flex flex-wrap gap-3 text-xs">
            <a
              href="https://supabase.com/dashboard/project/xaqlpbtobdnqpooostfd"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-ivory-soft px-4 py-2 font-semibold text-emeraldDeep hover:border-champagne"
            >
              Supabase (aurevia-platform) <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://app.netlify.com/teams/braiiner-stk/projects"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-ivory-soft px-4 py-2 font-semibold text-emeraldDeep hover:border-champagne"
            >
              Netlify (braiiner-stk) <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://github.com/braiiner429-byte/AURELIA"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-ivory-soft px-4 py-2 font-semibold text-emeraldDeep hover:border-champagne"
            >
              GitHub (AURELIA) <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Link
              to="/admin/storage"
              className="inline-flex items-center gap-1.5 rounded-full bg-emeraldDeep px-4 py-2 font-semibold text-ivory"
            >
              Ir a Storage Manager
            </Link>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
