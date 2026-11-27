import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, RotateCcw, Sparkles } from 'lucide-react';
import { XvGlamInvitationView } from '@/features/templates/components/XvGlamInvitationView';
import { usePageSeo } from '@/lib/seo';
import { createDefaultInvitationConfig, type InvitationConfig } from '@/types/template.types';

/**
 * Permisos reales del plan Aurevia Invita ($49.900 COP).
 * Excluye galería colaborativa, Photo Live, juegos, ranking, cabina DJ,
 * consulta de mesa, check-in, mensajes de voz y pantalla gigante.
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
  usePageSeo({
    title: 'Mis XV Años · Isabella (XV Glam) — Plan Aurevia Invita',
    description:
      'Invitación digital editorial XV Glam del plan Aurevia Invita ($49.900 COP): apertura con sello, música, cuenta regresiva, ubicaciones y confirmación RSVP.',
    canonicalPath: '/demo/invita/xv-glam',
    ogImage: '/images/demo/xv-glam-portrait.jpg',
  });

  const [replayKey, setReplayKey] = useState(0);

  return (
    <div className="min-h-screen bg-[#0B0B0D]">
      {/* Barra superior informativa del ejemplo Plan Invita */}
      <div className="sticky top-0 z-40 border-b border-[#D4AF37]/30 bg-[#131317]/95 px-4 py-2 text-xs text-[#FAF6EE] backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <Link
              to="/experiencias"
              className="inline-flex items-center gap-1.5 font-semibold text-[#E7C873] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Catálogo</span>
            </Link>
            <span className="text-white/25">|</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#E7C873]">
              <Sparkles className="h-3 w-3" />
              Plan Invita · $49.900 COP · XV Glam
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReplayKey((k) => k + 1)}
              className="inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1 text-[11px] font-medium text-white/85 hover:bg-white/10"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Ver apertura</span>
            </button>
            <Link
              to="/#planes"
              className="rounded-full bg-[#D4AF37] px-3 py-1 text-[11px] font-bold text-[#0B0B0D] hover:bg-[#E7C873]"
            >
              Elegir Plan Invita
            </Link>
          </div>
        </div>
      </div>

      {/* Renderizado exclusivo del plan Invita (sin módulos de planes superiores) */}
      {INVITA_PLAN_PERMISSIONS.rsvp && !INVITA_PLAN_PERMISSIONS.liveGallery && (
        <XvGlamInvitationView
          key={replayKey}
          config={XV_GLAM_DEMO_CONFIG}
          signedUrls={{}}
          isDemoMode
          forceShowIntro
        />
      )}
    </div>
  );
}
