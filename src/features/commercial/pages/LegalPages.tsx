import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import { usePageSeo } from '@/lib/seo';

export function PrivacyPolicyPage() {
  usePageSeo({
    title: 'Política de Privacidad y Tratamiento de Datos · AUREVIA',
    description: 'Lineamientos de protección de datos personales en AUREVIA Colombia.',
    canonicalPath: '/privacidad',
  });

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#202320]">
      <header className="border-b border-[#EDE5D8] bg-[#FAF8F3] px-6 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link to="/">
            <AureviaLogo />
          </Link>
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#193B32]">
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al inicio
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-5 px-6 py-12 text-sm leading-relaxed text-[#585E58]">
        <h1 className="font-serif text-4xl font-semibold text-[#193B32]">
          Política de Privacidad y Tratamiento de Datos
        </h1>
        <p className="rounded-xl border border-[#EDE5D8] bg-[#FDFCF9] p-4 text-xs text-[#202320]">
          <strong>Aviso importante:</strong> Este documento constituye un marco operativo base conforme a los principios de la Ley 1581 de 2012 en Colombia y debe ser revisado por el propietario y su asesoría jurídica antes de su publicación definitiva.
        </p>
        <p>
          <strong>1. Finalidad de los datos:</strong> Los datos proporcionados en formularios de cotización, confirmación de asistencia (RSVP), registro de mesas, dedicatorias y álbumes colaborativos se utilizan exclusivamente para la organización, control de acceso y experiencia interactiva de la celebración contratada.
        </p>
        <p>
          <strong>2. Privacidad de menores y fotografías:</strong> Las fotografías cargadas en AUREVIA Memories se guardan en almacenamiento privado con acceso seguro y pasan por revisión del anfitrión antes de mostrarse en galerías o pantallas.
        </p>
        <p>
          <strong>3. Derechos del titular:</strong> Los asistentes y organizadores pueden solicitar la actualización, rectificación o eliminación de sus registros y fotografías a través del anfitrión del evento o los canales de contacto de AUREVIA.
        </p>
      </main>
    </div>
  );
}

export function TermsOfServicePage() {
  usePageSeo({
    title: 'Términos y Condiciones del Servicio · AUREVIA',
    description: 'Condiciones comerciales de contratación de AUREVIA en Colombia.',
    canonicalPath: '/terminos',
  });

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#202320]">
      <header className="border-b border-[#EDE5D8] bg-[#FAF8F3] px-6 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link to="/">
            <AureviaLogo />
          </Link>
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#193B32]">
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al inicio
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-5 px-6 py-12 text-sm leading-relaxed text-[#585E58]">
        <h1 className="font-serif text-4xl font-semibold text-[#193B32]">
          Términos Comerciales del Servicio
        </h1>
        <p className="rounded-xl border border-[#EDE5D8] bg-[#FDFCF9] p-4 text-xs text-[#202320]">
          <strong>Aviso importante:</strong> Documento base de condiciones operativas sujeto a validación jurídica del propietario del negocio.
        </p>
        <p>
          <strong>1. Alcance del servicio:</strong> Cada paquete (Essential, Memories, Experience o Signature) habilita los servicios contratados, la capacidad de almacenamiento para fotografías y el tiempo de vigencia indicados en tu orden de pedido.
        </p>
        <p>
          <strong>2. Pagos y activación:</strong> Las reservas se confirman mediante el anticipo acordado por transferencia, Nequi o Daviplata y registro manual en el sistema. No se procesan tarjetas en línea en esta etapa.
        </p>
        <p>
          <strong>3. Disponibilidad técnica:</strong> Las experiencias en vivo (juegos interactivos AUREVIA PLAY y pantalla gigante AUREVIA LIVE) requieren conexión estable a internet en el salón y en los celulares de los invitados.
        </p>
      </main>
    </div>
  );
}
