import {
  UNIVERSAL_STYLE_PRESETS,
  type StyleCategoryGroup,
  type StylePresetId,
} from '@/lib/stylePresets';
import { AUREVIA_CONTACT } from '@/lib/brandConfig';
import {
  createDefaultInvitationConfig,
  type CategoryMetaConfig,
  type InvitationConfig,
} from '@/types/template.types';

export type NewCategoryStyleId =
  | 'sweet_bloom'
  | 'little_dream'
  | 'modern_baby'
  | 'golden_achievement'
  | 'future_motion'
  | 'academic_prestige'
  | 'executive_black'
  | 'business_pulse'
  | 'modern_summit';

export interface NewCategoryShowcaseItem {
  presetId: NewCategoryStyleId;
  categoryGroup: Exclude<StyleCategoryGroup, 'wedding_xv'>;
  categoryLabel: string;
  demoSlug: string;
  demoTitle: string;
  tagline: string;
  coverUrl: string;
  compatibleModules: string[];
  config: InvitationConfig;
}

const FUTURE_DAYS = (days: number) =>
  new Date(Date.now() + 1000 * 60 * 60 * 24 * days).toISOString();

function buildConfigForNewStyle(
  presetId: NewCategoryStyleId,
  params: {
    title: string;
    subtitle: string;
    honorees: string;
    monogram: string;
    coverUrl: string;
    daysAhead: number;
    venueName: string;
    address: string;
    welcomeTitle: string;
    welcomeBody: string;
    dressCodeTitle: string;
    dressCodeDescription: string;
    paletteNotes: string;
    giftTitle: string;
    giftDescription: string;
    schedule: InvitationConfig['schedule'];
    galleryUrls: Array<{ id: string; url: string; caption: string }>;
    categoryMeta: CategoryMetaConfig;
  },
): InvitationConfig {
  const preset = UNIVERSAL_STYLE_PRESETS[presetId];
  const base = createDefaultInvitationConfig(preset.baseTemplateId, {
    title: params.title,
    subtitle: params.subtitle,
    honorees: params.honorees,
    monogram: params.monogram,
    heroPhotoPath: params.coverUrl,
    eventType: preset.suggestedDbEventType,
    eventDate: FUTURE_DAYS(params.daysAhead),
    timezone: 'America/Bogota',
    theme: { ...preset.theme },
    location: {
      venueName: params.venueName,
      address: params.address,
      googleMapsUrl: 'https://maps.google.com',
      wazeUrl: 'https://waze.com',
    },
    dressCode: {
      title: params.dressCodeTitle,
      description: params.dressCodeDescription,
      paletteNotes: params.paletteNotes,
    },
    giftInfo: {
      title: params.giftTitle,
      description: params.giftDescription,
      note: '',
    },
    schedule: params.schedule,
    customMessages: {
      welcomeTitle: params.welcomeTitle,
      welcomeBody: params.welcomeBody,
      footerNote: 'Una experiencia creada con Aurevia · Invitaciones con vida propia.',
    },
    galleryPhotos: params.galleryUrls.map((g) => ({
      id: g.id,
      storagePath: g.url,
      caption: g.caption,
    })),
    animationStyle: 'editorial_reveal',
    stylePresetId: presetId,
    templateCategory: preset.templateCategory,
    categoryMeta: params.categoryMeta,
    identity: { ...preset.identity },
    motion: {
      introType: preset.recommendedMotion.introType,
      introFirstVisitOnly: false,
      introDurationMs: 2400,
      introHeadline: params.title,
      titleReveal: 'scale',
      photoMotion: 'ken_burns',
      particlesEnabled: preset.recommendedMotion.particlesType !== 'none',
      particlesType: presetId === 'sweet_bloom' ? 'golden_dust' : preset.recommendedMotion.particlesType,
      particlesDensity: presetId === 'sweet_bloom' ? 'high' : 'medium',
      ambientPrimaryEffect: presetId === 'sweet_bloom' ? 'watercolor_motion' : undefined,
      ambientSecondaryEffect: presetId === 'sweet_bloom' ? 'champagne_lights' : undefined,
      ambientOpacity: presetId === 'sweet_bloom' ? 0.92 : 0.68,
      ambientSpeed: presetId === 'sweet_bloom' ? 'balanced' : 'balanced',
      lightingEffect: presetId === 'sweet_bloom' ? 'silk_motion' : preset.recommendedMotion.lightingEffect,
      lightingColor: preset.recommendedMotion.lightingColor,
      lightingIntensity: 'medium',
      sectionTransition: 'fade',
      buttonAnimation: 'lift',
      confettiEnabled: true,
      parallaxEnabled: true,
      goldSweepEnabled: true,
      signatureMotionProfile: presetId === 'sweet_bloom' ? 'soft_celebration' : undefined,
    },
  });

  base.sections = base.sections.map((s) => ({ ...s, enabled: true }));
  return base;
}

export const NEW_CATEGORY_SHOWCASE_ITEMS: NewCategoryShowcaseItem[] = [
  // ── A. BABY SHOWER (3) ────────────────────────────────────────────────────
  {
    presetId: 'sweet_bloom',
    categoryGroup: 'baby_shower',
    categoryLabel: 'Baby Shower · Little Miracle',
    demoSlug: 'baby-shower-emma',
    demoTitle: 'Baby Emma',
    tagline: 'Vainilla, arena, rosa empolvado, dorado suave y avellana.',
    coverUrl: '/images/editorial/baby-shower-cover.jpg',
    compatibleModules: ['Invitación & Música', 'Confirmación Familiar', 'Mesa de Regalos', 'Aurevia Social', 'Dedicatorias'],
    config: buildConfigForNewStyle('sweet_bloom', {
      title: 'Un pequeño milagro en camino',
      subtitle: 'Te esperamos con todo nuestro amor',
      honorees: 'Baby Emma',
      monogram: 'E',
      coverUrl: '/images/editorial/baby-shower-cover.jpg',
      daysAhead: 24,
      venueName: 'Salón Jardín La Toscana',
      address: 'Av. El Poblado #18-45, Medellín',
      welcomeTitle: 'Un pequeño milagro en camino',
      welcomeBody:
        'Te esperamos con todo nuestro amor. Acompáñanos a celebrar la dulce llegada de Baby Emma entre zapatitos tejidos, recuerdos tiernos y el cariño de nuestra familia.',
      dressCodeTitle: 'Tonos Vainilla, Arena y Rosa',
      dressCodeDescription: 'Estilo brunch familiar cálido y acogedor.',
      paletteNotes: 'Vainilla, arena, rosa empolvado o avellana suave.',
      giftTitle: 'Mesa de Regalos & Detalles',
      giftDescription:
        'Tu presencia y cariño son nuestro mayor regalo. Si deseas obsequiar un detalle para Baby Emma, preparamos una lista sugerida con amor.',
      schedule: [
        { id: 'bs-1', time: '15:00', title: 'Bienvenida & Recuerdos', description: 'Recepción familiar y estación de fotografías.' },
        { id: 'bs-2', time: '16:15', title: 'Deseos para Baby Emma', description: 'Dedicatorias para su primer álbum de recuerdos.' },
        { id: 'bs-3', time: '17:30', title: 'Mesa Dulce & Brindis', description: 'Compartir en familia y apertura de detalles.' },
      ],
      galleryUrls: [
        { id: 'bsg-1', url: '/images/editorial/baby-shower-cover.jpg', caption: 'Camila & Andrés · Un pequeño milagro en camino' },
        { id: 'bsg-2', url: '/images/editorial/baby-shower-moment-1.jpg', caption: 'Zapatitos tejidos, manta y detalles para Baby Emma' },
        { id: 'bsg-3', url: '/images/editorial/baby-shower-moment-2.jpg', caption: 'Brindis en familia' },
      ],
      categoryMeta: {
        babyName: 'Baby Emma',
        parentsNames: 'Camila & Andrés · Futuros papás',
        activitiesNote: 'Estación de dedicatorias, recuerdos para Baby Emma y rincón fotográfico.',
      },
    }),
  },
  {
    presetId: 'little_dream',
    categoryGroup: 'baby_shower',
    categoryLabel: 'Baby Shower · Cuento Etéreo',
    demoSlug: 'bienvenida-baby-noah',
    demoTitle: 'Bienvenida Baby Noah',
    tagline: 'Celeste claro, lila suave, estrellas flotantes y luz de cuento.',
    coverUrl: '/images/editorial/baby-shower-cover.jpg',
    compatibleModules: ['Invitación & Música', 'RSVP Familiar', 'Photo Live', 'Dedicatorias de Voz'],
    config: buildConfigForNewStyle('little_dream', {
      title: 'Bienvenida Baby Noah',
      subtitle: 'Bajo un cielo de sueños te esperamos con amor',
      honorees: 'Baby Noah',
      monogram: 'N ★ S',
      coverUrl: '/images/editorial/baby-shower-cover.jpg',
      daysAhead: 31,
      venueName: 'Salón Mirador Celeste',
      address: 'Calle 85 #11-28, Bogotá',
      welcomeTitle: 'Un Pequeño Viajero Está Por Llegar',
      welcomeBody:
        'Queremos reunir a quienes más queremos antes de conocer la carita de Noah. Prepárate para una tarde mágica llena de risas y recuerdos.',
      dressCodeTitle: 'Celeste, Marfil o Blanco',
      dressCodeDescription: 'Vestimenta cómoda y luminosa para celebrar en familia.',
      paletteNotes: 'Celeste claro, lila pastel, blanco marfil y dorado sutil.',
      giftTitle: 'Lista de Sueños para Noah',
      giftDescription:
        'Agradecemos tu compañía por encima de todo. Tendremos rincón de cuentos donde puedes dejar un libro firmado para su biblioteca.',
      schedule: [
        { id: 'ld-1', time: '15:30', title: 'Rincón de Cuentos y Fotos', description: 'Firma del libro infantil de Noah.' },
        { id: 'ld-2', time: '16:30', title: 'Bingo & Adivinanzas', description: 'Actividades interactivas en vivo.' },
        { id: 'ld-3', time: '18:00', title: 'Brindis Bajo las Estrellas', description: 'Mesa de postres y despedida.' },
      ],
      galleryUrls: [
        { id: 'ldg-1', url: '/images/editorial/baby-shower-cover.jpg', caption: 'Decoración en tonos celeste y marfil' },
        { id: 'ldg-2', url: '/images/editorial/hero-celebration.jpg', caption: 'Mesa luminosa de bienvenida' },
      ],
      categoryMeta: {
        babyName: 'Noah Alejandro',
        parentsNames: 'Laura & Mateo · Futuros Papás',
        activitiesNote: 'Deja un cuento dedicado y graba un mensaje de voz para cuando Noah cumpla 1 año.',
      },
    }),
  },
  {
    presetId: 'modern_baby',
    categoryGroup: 'baby_shower',
    categoryLabel: 'Baby Shower · Editorial Neutro',
    demoSlug: 'dulce-espera-sofia',
    demoTitle: 'Dulce Espera de Sofía',
    tagline: 'Arena, verde seco, terracota suave y composición minimalista.',
    coverUrl: '/images/editorial/baby-shower-cover.jpg',
    compatibleModules: ['Invitación & Música', 'RSVP', 'Galería Editorial', 'Photo Live'],
    config: buildConfigForNewStyle('modern_baby', {
      title: 'Dulce Espera de Sofía',
      subtitle: 'Tarde editorial celebrando una nueva vida',
      honorees: 'Sofía Valentina',
      monogram: 'S · V',
      coverUrl: '/images/editorial/baby-shower-cover.jpg',
      daysAhead: 36,
      venueName: 'Casa Terracota',
      address: 'Km 4 Vía Las Palmas, Envigado',
      welcomeTitle: 'El Regalo Más Grande de Nuestras Vidas',
      welcomeBody:
        'Nos llena de emoción compartir contigo la espera de Sofía en un encuentro íntimo, sereno y lleno de gratitud.',
      dressCodeTitle: 'Tonos Tierra & Lino',
      dressCodeDescription: 'Casual elegante en tonos naturales.',
      paletteNotes: 'Arena, blanco cálido, terracota suave o verde oliva.',
      giftTitle: 'Detalles con Sentido',
      giftDescription:
        'Contaremos con cofre de sobres y mesa de regalos seleccionada con amor para su habitación.',
      schedule: [
        { id: 'mb-1', time: '16:00', title: 'Cóctel Natural', description: 'Infusiones botánicas y retratos.' },
        { id: 'mb-2', time: '17:00', title: 'Ceremonia de Deseos', description: 'Palabras de familia y padrinos.' },
        { id: 'mb-3', time: '18:30', title: 'Cena Ligera', description: 'Compartir al atardecer.' },
      ],
      galleryUrls: [
        { id: 'mbg-1', url: '/images/editorial/baby-shower-cover.jpg', caption: 'Inspiración orgánica' },
        { id: 'mbg-2', url: '/images/steps/step-2-personalizamos.jpg', caption: 'Detalles de papelería' },
      ],
      categoryMeta: {
        babyName: 'Sofía Valentina',
        parentsNames: 'Mariana & Nicolás',
        activitiesNote: 'Polaroid guestbook en vivo y tarjetas de buenos augurios.',
      },
    }),
  },

  // ── B. GRADUACIONES (3) ───────────────────────────────────────────────────
  {
    presetId: 'golden_achievement',
    categoryGroup: 'graduation',
    categoryLabel: 'Graduaciones · Gala Dorada',
    demoSlug: 'graduacion-valentina',
    demoTitle: 'Graduación de Valentina',
    tagline: 'Negro gala, oro luminoso, destellos sutiles y alto impacto.',
    coverUrl: '/images/editorial/graduation-cover.jpg',
    compatibleModules: ['Invitación Gala', 'Cronograma', 'Photo Live', 'Juegos & DJ', 'Pantalla Gigante'],
    config: buildConfigForNewStyle('golden_achievement', {
      title: 'Graduación de Valentina',
      subtitle: 'Gala de Celebración · Promoción 2027',
      honorees: 'Valentina Gómez',
      monogram: 'V · 27',
      coverUrl: '/images/editorial/graduation-cover.jpg',
      daysAhead: 29,
      venueName: 'Grand Ballroom Metropolitan',
      address: 'Carrera 7 #71-21, Bogotá',
      welcomeTitle: 'El Esfuerzo Hoy Brilla en Oro',
      welcomeBody:
        'Años de estudio, trasnochos y sueños hoy se transforman en un título que celebro junto a mi familia y grandes amigos.',
      dressCodeTitle: 'Black Tie / Gala',
      dressCodeDescription: 'Vestido largo o smoking oscuro.',
      paletteNotes: 'Negro, dorado champaña o marfil.',
      giftTitle: 'Brindis & Buenos Deseos',
      giftDescription: 'Tu presencia en la pista y un mensaje especial son el mejor regalo de grado.',
      schedule: [
        { id: 'ga-1', time: '17:00', title: 'Ceremonia Solemne', description: 'Auditorio Central · Entrega de diplomas.' },
        { id: 'ga-2', time: '20:00', title: 'Recepción & Alfombra Dorada', description: 'Cóctel de bienvenida y cabina de fotos.' },
        { id: 'ga-3', time: '21:30', title: 'Brindis Familiar & Fiesta', description: 'Cena de gala, música en vivo y DJ.' },
      ],
      galleryUrls: [
        { id: 'gag-1', url: '/images/editorial/graduation-cover.jpg', caption: 'Retrato oficial de grado' },
        { id: 'gag-2', url: '/images/steps/step-4-disfruta.jpg', caption: 'Brindis con familia y promoción' },
      ],
      categoryMeta: {
        graduateName: 'Valentina Gómez Ríos',
        degreeOrAchievement: 'Arquitectura y Diseño Urbano · Suma Cum Laude',
        institutionName: 'Universidad de los Andes',
        familyDedication: 'Con gratitud infinita a mis padres y abuelos por creer siempre en mis alas.',
      },
    }),
  },
  {
    presetId: 'future_motion',
    categoryGroup: 'graduation',
    categoryLabel: 'Graduaciones · Energía & Futuro',
    demoSlug: 'logro-sebastian',
    demoTitle: 'Logro de Sebastián',
    tagline: 'Azul profundo, plata, reflejos cian y ritmo moderno.',
    coverUrl: '/images/editorial/graduation-cover.jpg',
    compatibleModules: ['Invitación Dinámica', 'RSVP QR', 'Photo Live', 'Cabina DJ', 'Ranking Mesas'],
    config: buildConfigForNewStyle('future_motion', {
      title: 'Logro de Sebastián',
      subtitle: 'Celebrando el inicio de una nueva etapa profesional',
      honorees: 'Sebastián Mejía',
      monogram: 'S · ING',
      coverUrl: '/images/editorial/graduation-cover.jpg',
      daysAhead: 21,
      venueName: 'Sky Rooftop 360',
      address: 'Av. San Martín #14-90, Cartagena',
      welcomeTitle: 'El Futuro Comienza Hoy',
      welcomeBody:
        'Cerramos un ciclo inolvidable y abrimos las puertas a nuevos horizontes. ¡Acompáñame a celebrar este logro con música, fotos y alegría!',
      dressCodeTitle: 'Cóctel Moderno',
      dressCodeDescription: 'Smart formal / cóctel nocturno.',
      paletteNotes: 'Azul noche, plata, blanco o negro.',
      giftTitle: 'Regalos & Experiencias',
      giftDescription: 'Habrá estación de lluvia de sobres y muro de deseos en vivo.',
      schedule: [
        { id: 'fm-1', time: '19:30', title: 'Ingreso QR & Cóctel', description: 'Bienvenida en terraza panorámica.' },
        { id: 'fm-2', time: '20:45', title: 'Homenaje & Video Resumen', description: 'Mejores momentos de la carrera.' },
        { id: 'fm-3', time: '21:30', title: 'After Party & DJ Set', description: 'Votaciones musicales en vivo.' },
      ],
      galleryUrls: [
        { id: 'fmg-1', url: '/images/editorial/graduation-cover.jpg', caption: 'Celebración de grado' },
        { id: 'fmg-2', url: '/images/steps/step-4-disfruta.jpg', caption: 'Amigos de promoción' },
      ],
      categoryMeta: {
        graduateName: 'Sebastián Mejía Paredes',
        degreeOrAchievement: 'Ingeniería de Sistemas & Ciencia de Datos',
        institutionName: 'Universidad EAFIT',
        familyDedication: 'Dedicado a mi familia y compañeros que hicieron épico este camino.',
      },
    }),
  },
  {
    presetId: 'academic_prestige',
    categoryGroup: 'graduation',
    categoryLabel: 'Graduaciones · Prestigio Institucional',
    demoSlug: 'noche-graduacion-laura',
    demoTitle: 'Noche de Graduación de Laura',
    tagline: 'Vino tinto, azul marino, beige y sellos académicos refinados.',
    coverUrl: '/images/editorial/graduation-cover.jpg',
    compatibleModules: ['Invitación Clásica', 'RSVP Familiar', 'Galería', 'Dedicatorias'],
    config: buildConfigForNewStyle('academic_prestige', {
      title: 'Graduación de Laura',
      subtitle: 'Ceremonia de Grado & Recepción Familiar',
      honorees: 'Laura Castillo',
      monogram: 'L · MD',
      coverUrl: '/images/editorial/graduation-cover.jpg',
      daysAhead: 42,
      venueName: 'Club El Nogal · Salón Imperial',
      address: 'Carrera 7 #78-96, Bogotá',
      welcomeTitle: 'Vocación, Disciplina y Gratitud',
      welcomeBody:
        'Hoy culmina una etapa de entrega y servicio. Será un honor celebrar junto a quienes sostuvieron mi mano durante toda la carrera.',
      dressCodeTitle: 'Formal Clásico',
      dressCodeDescription: 'Traje formal o vestido de gala.',
      paletteNotes: 'Vino tinto, azul marino, champaña y marfil.',
      giftTitle: 'Gratitud Compartida',
      giftDescription: 'Tu abrazo y presencia en la ceremonia son nuestro tesoro más grande.',
      schedule: [
        { id: 'ap-1', time: '16:00', title: 'Ceremonia de Investidura', description: 'Aula Máxima · Juramento profesional.' },
        { id: 'ap-2', time: '19:30', title: 'Cena de Honor', description: 'Discursos de familia y brindis.' },
        { id: 'ap-3', time: '21:30', title: 'Baile & Recuerdos', description: 'Álbum colaborativo y música en vivo.' },
      ],
      galleryUrls: [
        { id: 'apg-1', url: '/images/editorial/graduation-cover.jpg', caption: 'Investidura académica' },
        { id: 'apg-2', url: '/images/steps/step-4-disfruta.jpg', caption: 'Recepción familiar' },
      ],
      categoryMeta: {
        graduateName: 'Dra. Laura Fernanda Castillo',
        degreeOrAchievement: 'Medicina y Cirugía · Mención de Honor',
        institutionName: 'Pontificia Universidad Javeriana',
        familyDedication: 'Para mamá y papá: cada logro lleva su nombre grabado en el corazón.',
      },
    }),
  },

  // ── C. EVENTOS CORPORATIVOS (3) ───────────────────────────────────────────
  {
    presetId: 'executive_black',
    categoryGroup: 'corporate',
    categoryLabel: 'Corporativo · Gala Ejecutiva',
    demoSlug: 'aurevia-business-summit-2027',
    demoTitle: 'Aurevia Business Summit 2027',
    tagline: 'Carbón ejecutivo, oro metálico y arquitectura de alto nivel.',
    coverUrl: '/images/editorial/corporate-cover.jpg',
    compatibleModules: ['Registro QR Ejecutivo', 'Agenda', 'Speakers', 'Patrocinadores', 'Pantalla Gigante'],
    config: buildConfigForNewStyle('executive_black', {
      title: 'Aurevia Business Summit 2027',
      subtitle: 'Foro Anual de Liderazgo, Innovación & Experiencia',
      honorees: 'Business Summit 2027',
      monogram: 'ABS · 27',
      coverUrl: '/images/editorial/corporate-cover.jpg',
      daysAhead: 45,
      venueName: 'Centro de Convenciones Ágora',
      address: 'Av. La Esperanza #40-20, Bogotá',
      welcomeTitle: 'Donde las Decisiones Transforman Industrias',
      welcomeBody:
        'Un encuentro privado para directivos, fundadores y aliados estratégicos centrado en visión comercial, tecnología aplicada y networking de alto valor.',
      dressCodeTitle: 'Business Formal',
      dressCodeDescription: 'Traje ejecutivo o sastre formal.',
      paletteNotes: 'Negro, grafito, azul oscuro o blanco.',
      giftTitle: 'Kit Ejecutivo & Memorias',
      giftDescription: 'Los asistentes recibirán credenciales QR, acceso a memorias digitales y galería en vivo.',
      schedule: [
        { id: 'eb-1', time: '08:30', title: 'Acreditación QR & Café', description: 'Check-in ágil con pase digital.' },
        { id: 'eb-2', time: '09:30', title: 'Keynote de Apertura', description: 'Tendencias 2027 y crecimiento sostenible.' },
        { id: 'eb-3', time: '11:30', title: 'Panel Directivo & Networking', description: 'Almuerzo privado y mesa de aliados.' },
      ],
      galleryUrls: [
        { id: 'ebg-1', url: '/images/editorial/corporate-cover.jpg', caption: 'Escenario principal Summit' },
        { id: 'ebg-2', url: '/images/steps/step-5-conserva.jpg', caption: 'Cobertura fotográfica en vivo' },
      ],
      categoryMeta: {
        companyName: 'Aurevia Corporate Experiences',
        ctaLabel: 'Confirmar Credencial Ejecutiva',
        ctaUrl: '#aurevia-rsvp-section',
        officialWebsite: 'https://aureviaeventos.netlify.app',
        contactEmail: AUREVIA_CONTACT.email,
        materialsNote: 'Memorias ejecutivas en PDF y certificado digital tras finalizar el foro.',
        sponsors: ['Grupo Altura', 'Banco Andino', 'CloudLatam', 'Vanguardia Legal'],
        speakers: [
          { name: 'Dra. Carolina Vélez', role: 'CEO · Grupo Altura', topic: 'Estrategia comercial en mercados premium' },
          { name: 'Ing. Daniel Orozco', role: 'CTO · CloudLatam', topic: 'Arquitectura escalable sin fricción' },
        ],
      },
    }),
  },
  {
    presetId: 'business_pulse',
    categoryGroup: 'corporate',
    categoryLabel: 'Corporativo · Lanzamiento Tech',
    demoSlug: 'lanzamiento-vision-tech',
    demoTitle: 'Lanzamiento Vision Tech',
    tagline: 'Azul corporativo, blanco limpio, cian vibrante y ritmo dinámico.',
    coverUrl: '/images/editorial/corporate-cover.jpg',
    compatibleModules: ['Registro Asistentes', 'Speakers', 'Agenda Interactiva', 'Photo Live', 'Encuestas'],
    config: buildConfigForNewStyle('business_pulse', {
      title: 'Lanzamiento Vision Tech',
      subtitle: 'Keynote Oficial · Presentación de Plataforma 2027',
      honorees: 'Vision Tech 2027',
      monogram: 'VT · 27',
      coverUrl: '/images/editorial/corporate-cover.jpg',
      daysAhead: 18,
      venueName: 'Auditorio Ruta N · Torre Innovación',
      address: 'Calle 67 #52-20, Medellín',
      welcomeTitle: 'El Siguiente Salto Tecnológico',
      welcomeBody:
        'Descubre en primicia nuestra nueva generación de soluciones conectadas con demostraciones en vivo, panel de producto y experiencia interactiva.',
      dressCodeTitle: 'Smart Business',
      dressCodeDescription: 'Estilo ejecutivo moderno.',
      paletteNotes: 'Azul marino, blanco, gris claro.',
      giftTitle: 'Material Digital & Demo Access',
      giftDescription: 'Descarga la ficha técnica oficial y accede a las fotografías del lanzamiento.',
      schedule: [
        { id: 'bp-1', time: '17:00', title: 'Registro & Zona Experiencia', description: 'Estaciones interactivas y bienvenida.' },
        { id: 'bp-2', time: '18:00', title: 'Presentación Vision Tech', description: 'Demostración en vivo en pantalla gigante.' },
        { id: 'bp-3', time: '19:30', title: 'Cóctel & Networking', description: 'Cierre con invitados y prensa.' },
      ],
      galleryUrls: [
        { id: 'bpg-1', url: '/images/editorial/corporate-cover.jpg', caption: 'Auditorio de lanzamiento' },
        { id: 'bpg-2', url: '/images/steps/step-1-cuentanos.jpg', caption: 'Equipo de producto' },
      ],
      categoryMeta: {
        companyName: 'Vision Tech Labs',
        ctaLabel: 'Reservar Cupo al Lanzamiento',
        ctaUrl: '#aurevia-rsvp-section',
        officialWebsite: 'https://aureviaeventos.netlify.app',
        contactEmail: AUREVIA_CONTACT.email,
        materialsNote: 'Press kit digital y acceso anticipado para invitados registrados.',
        sponsors: ['TechPulse', 'InnovaHub', 'Nexa Cloud'],
        speakers: [
          { name: 'Martín Saldarriaga', role: 'VP of Product · Vision Tech', topic: 'Lanzamiento Suite 2027' },
          { name: 'Paola Jiménez', role: 'Head of Design', topic: 'Experiencia móvil en tiempo real' },
        ],
      },
    }),
  },
  {
    presetId: 'modern_summit',
    categoryGroup: 'corporate',
    categoryLabel: 'Corporativo · Congreso & Networking',
    demoSlug: 'encuentro-empresarial-nova',
    demoTitle: 'Encuentro Empresarial Nova',
    tagline: 'Azul oscuro, esmeralda corporativo, agenda clara y enfoque B2B.',
    coverUrl: '/images/editorial/corporate-cover.jpg',
    compatibleModules: ['Check-In QR', 'Agenda Multi-Bloque', 'Speakers', 'Patrocinadores', 'Álbum Corporativo'],
    config: buildConfigForNewStyle('modern_summit', {
      title: 'Encuentro Empresarial Nova',
      subtitle: 'Congreso Regional de Alianzas & Crecimiento',
      honorees: 'Congreso Nova',
      monogram: 'NOVA',
      coverUrl: '/images/editorial/corporate-cover.jpg',
      daysAhead: 33,
      venueName: 'Hotel InterContinental · Gran Salón',
      address: 'Av. Colombia #2-72, Cali',
      welcomeTitle: 'Conectando Líderes de Alto Impacto',
      welcomeBody:
        'Dos bloques intensivos de conferencias prácticas, mesas de negocio y reconocimiento a empresas aliadas de la región.',
      dressCodeTitle: 'Ejecutivo Formal',
      dressCodeDescription: 'Traje ejecutivo o cóctel corporativo.',
      paletteNotes: 'Azul oscuro, esmeralda, blanco o gris.',
      giftTitle: 'Directorio & Memorias',
      giftDescription: 'Los participantes acreditados obtienen acceso al álbum oficial y directorio de ponentes.',
      schedule: [
        { id: 'ms-1', time: '09:00', title: 'Registro & Desayuno B2B', description: 'Mesas asignadas por sector.' },
        { id: 'ms-2', time: '10:30', title: 'Conferencias Centrales', description: 'Casos reales de expansión regional.' },
        { id: 'ms-3', time: '16:00', title: 'Premiación & Brindis', description: 'Proyección en vivo y cierre.' },
      ],
      galleryUrls: [
        { id: 'msg-1', url: '/images/editorial/corporate-cover.jpg', caption: 'Salón de conferencias Nova' },
        { id: 'msg-2', url: '/images/editorial/hero-celebration.jpg', caption: 'Cena de reconocimiento' },
      ],
      categoryMeta: {
        companyName: 'Red Empresarial Nova',
        ctaLabel: 'Registrar Asistencia',
        ctaUrl: '#aurevia-rsvp-section',
        officialWebsite: 'https://aureviaeventos.netlify.app',
        contactEmail: AUREVIA_CONTACT.email,
        materialsNote: 'Presentaciones descargables y resumen fotográfico post-evento.',
        sponsors: ['Alianza Pacífico', 'Cámara Nova', 'Fiduciaria Global'],
        speakers: [
          { name: 'Elena Montoya', role: 'Directora Regional · Nova', topic: 'Redes comerciales de alto rendimiento' },
          { name: 'Ricardo Franco', role: 'Socio Director · Capital Sur', topic: 'Inversión y escalamiento 2027' },
        ],
      },
    }),
  },
];

export function getShowcaseByPreset(presetId: StylePresetId): NewCategoryShowcaseItem | undefined {
  return NEW_CATEGORY_SHOWCASE_ITEMS.find((item) => item.presetId === presetId);
}

export function getShowcaseBySlug(slug: string): NewCategoryShowcaseItem | undefined {
  return NEW_CATEGORY_SHOWCASE_ITEMS.find((item) => item.demoSlug === slug);
}
