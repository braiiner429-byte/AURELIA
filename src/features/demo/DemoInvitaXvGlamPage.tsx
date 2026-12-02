import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, RotateCcw, Sparkles } from 'lucide-react';
import { formatCop } from '@/features/commercial/api/commercialApi';
import { RESTRUCTURED_PLANS } from '@/features/commercial/commercialCatalog';
import { DemoRsvpHost } from './components/DemoRsvpHost';
import { XvGlamInvitationView } from '@/features/templates/components/XvGlamInvitationView';
import { usePageSeo } from '@/lib/seo';
import { createDefaultInvitationConfig, type InvitationConfig } from '@/types/template.types';

/**
 * Permisos reales del plan Aurevia Invita ($50.000 COP).
 * Excluye confirmaciones, galería colaborativa, Photo Live, juegos, ranking,
 * cabina DJ, consulta de mesa, check-in, mensajes de voz y pantalla gigante.
 */
export const INVITA_PLAN_PERMISSIONS = {
  rsvp: true,
  liveGallery: false,
  photoBooth: false,
  games: false,
  ranking: false,
  djBooth: false,
  tableLookup: false,
  checkIn: false,
  voiceMemories: false,
  bigScreen: false,
} as const;

const XV_GLAM_DEMO_CONFIG: InvitationConfig = createDefaultInvitationConfig('xv_glam', {
  title: 'Mis XV Años',
  subtitle: 'Una noche dorada, íntima e inolvidable junto a quienes más amo.',
  honorees: 'Isabella Restrepo',
  monogram: 'XV · I',
  eventType: 'quinceanera',
  eventDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60).toISOString(),
  timezone: 'America/Bogota',
  heroPhotoPath: '/images/demo/xv-glam-portrait.jpg',
  location: {
    venueName: 'Club Campestre El Arrayán',
    address: 'Km 4 Vía Las Palmas, Salón Imperial, Medellín',
    googleMapsUrl: 'https://maps.google.com/?q=Medellin+Colombia',
    wazeUrl: 'https://waze.com/ul?ll=6.2442,-75.5812&navigate=yes',
  },
  ceremonyLocation: {
    enabled: true,
    title: 'Ceremonia de Acción de Gracias',
    timeLabel: '5:30 PM',
    venueName: 'Capilla Santa María de los Ángeles',
    address: 'Calle 10 Sur # 42-20, El Poblado, Medellín',
    googleMapsUrl: 'https://maps.google.com/?q=Medellin+Colombia',
    wazeUrl: 'https://waze.com/ul?ll=6.2088,-75.5681&navigate=yes',
  },
  familySection: {
    enabled: true,
    parentsTitle: 'Mis Padres',
    parentsNames: 'Andrés Restrepo & Carolina Gómez',
    godparentsTitle: 'Mis Padrinos',
    godparentsNames: 'Julián Mejía & Paula Arango',
  },
  schedule: [
    { id: '1', time: '5:30 PM', title: 'Ceremonia de Acción de Gracias', description: 'Bendición y palabras de bienvenida.' },
    { id: '2', time: '7:00 PM', title: 'Recepción y Cóctel de Bienvenida', description: 'Brindis inicial en la terraza dorada.' },
    { id: '3', time: '8:30 PM', title: 'Vals y Cena de Gala', description: 'Momento central junto a mi familia.' },
    { id: '4', time: '10:00 PM', title: 'Apertura de Pista y Celebración', description: 'Música, baile y brindis hasta la madrugada.' },
  ],
  dressCode: {
    title: 'Etiqueta Formal / Gala',
    description: 'Vestido largo de noche o traje formal oscuro.',
    paletteNotes: 'Con cariño, reservamos el dorado champaña para la quinceañera.',
    recommendedColors: ['#151518', '#4B1D3F', '#143328', '#E8DEC8'],
  },
  giftInfo: {
    title: 'Un Detalle con Cariño',
    description: 'Tu compañía en esta noche especial es mi mejor regalo.',
    note: 'Tendremos cofre para lluvia de sobres en la recepción.',
  },
  bankTransfer: {
    enabled: true,
    showEnvelopeRain: true,
    bankName: 'Bancolombia',
    accountHolder: 'Carolina Gómez (Madre)',
    accountTypeAndNumber: 'Ahorros 000-000000-00 (Demo)',
    note: 'Datos de ejemplo para demostración del plan Invita.',
  },
  closingSection: {
    title: 'Te Espero',
    message: 'Será un honor celebrar contigo este sueño hecho realidad.',
    photoPath: '/images/demo/xv-glam-closing.jpg',
  },
  galleryPhotos: [
    { id: 'g1', storagePath: '/images/demo/xv-glam-gala.jpg', caption: 'Recepción de Gala' },
  ],
  customMessages: {
    welcomeTitle: 'El Comienzo de un Nuevo Capítulo',
    welcomeBody:
      'Hay sueños que se esperan toda la vida y momentos que cobran sentido solo cuando se comparten con quienes amamos.',
    footerNote: 'Gracias por ser parte de mis XV años.',
  },
  sections: [
    { id: 'cover', enabled: true },
    { id: 'message', enabled: true },
    { id: 'countdown', enabled: true },
    { id: 'location', enabled: true },
    { id: 'gallery', enabled: true },
    { id: 'schedule', enabled: true },
    { id: 'dress_code', enabled: true },
    { id: 'gift_info', enabled: true },
    { id: 'rsvp', enabled: true },
    { id: 'footer', enabled: true },
  ],
});

export function DemoInvitaXvGlamPage() {
  const plan = RESTRUCTURED_PLANS.essential;
  usePageSeo({
    title: plan.ogTitle,
    description: plan.ogDescription,
    canonicalPath: '/demo/invita',
    ogImage: plan.coverImageUrl,
  });

  const [replayKey, setReplayKey] = useState(0);

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      {/* Barra superior informativa del ejemplo Plan Invita (Luxury Light) */}
      <div className="sticky top-0 z-40 border-b border-[#EDE2D2] bg-[#FFFDFA]/92 px-4 py-2.5 text-xs text-[#68574A] backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <Link
              to="/experiencias?cat=quinceanera&plan=essential"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D9C8B3] bg-[#FFFDFA] px-3 py-1 font-semibold text-[#68574A] transition hover:border-[#B99A65]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#B99A65]" />
              <span>Experiencias</span>
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#B99A65]/45 bg-[#EDE2D2]/80 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#68574A]">
              <Sparkles className="h-3 w-3 text-[#B99A65]" />
              Plan Invita · {formatCop(plan.priceCop)} COP · XV Glam
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReplayKey((k) => k + 1)}
              className="inline-flex items-center gap-1 rounded-full border border-[#D9C8B3] bg-[#FFFDFA] px-3 py-1 text-[11px] font-medium text-[#68574A] transition hover:border-[#B99A65] hover:bg-[#EDE2D2]/50"
            >
              <RotateCcw className="h-3 w-3 text-[#B99A65]" />
              <span>Ver apertura</span>
            </button>
            <Link
              to="/experiencias?plan=essential#planes"
              className="rounded-full bg-[#D4AF37] px-3 py-1 text-[11px] font-bold text-[#0B0B0D] hover:bg-[#E7C873]"
            >
              Elegir Plan Invita
            </Link>
          </div>
        </div>
      </div>

      {/* Renderizado exclusivo del plan Invita (sin módulos de planes superiores) */}
      <DemoRsvpHost scope="commercial:xv-isabella:essential" />
      {INVITA_PLAN_PERMISSIONS.rsvp && !INVITA_PLAN_PERMISSIONS.liveGallery && (
        <XvGlamInvitationView
          key={replayKey}
          config={XV_GLAM_DEMO_CONFIG}
          signedUrls={{}}
          isDemoMode
          demoRsvpScope="commercial:xv-isabella:essential"
          forceShowIntro
        />
      )}
    </div>
  );
}
