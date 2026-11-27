import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { jsPDF } from 'jspdf';
import {
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  Disc3,
  FileDown,
  Gamepad2,
  Heart,
  MailOpen,
  MessageCircle,
  MonitorPlay,
  Sparkles,
  Users,
} from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import { AmbientAudioControl } from '@/components/cinematic/AmbientAudioControl';
import {
  AmbientGlow,
  CinematicLight,
  CrystalLight,
  GoldenBokeh,
  GoldenDust,
  MetallicShine,
  SilkMotion,
  SoftParallax,
} from '@/components/cinematic/LightingEffects';
import { EffectsToggleButton, RevealOnScroll } from '@/components/cinematic/RevealOnScroll';
import {
  ServiceShowcaseVisual,
  type ShowcaseVisualKey,
} from '@/components/cinematic/ServiceShowcaseVisuals';
import {
  COMMERCIAL_EXCLUSIONS,
  COMPARISON_ROWS,
  RESTRUCTURED_PLANS,
  type PlanCode,
} from '@/features/commercial/commercialCatalog';
import { CustomExperienceBuilder } from '@/features/commercial/components/CustomExperienceBuilder';
import {
  createVerifiedQuote,
  formatCop,
  listCommercialAddons,
  listCommercialPackages,
  type CommercialPackage,
} from '@/features/commercial/api/commercialApi';
import { usePageSeo } from '@/lib/seo';

const PRODUCTS: Array<{
  name: string;
  title: string;
  visualKey: ShowcaseVisualKey;
  icon: typeof MailOpen;
  eventFit: string;
  example: string;
  points: string[];
}> = [
  {
    name: 'Aurevia Invite',
    title: 'Tu invitación digital personalizada.',
    visualKey: 'invite',
    icon: MailOpen,
    eventFit: 'Bodas, XV años, cumpleaños y aniversarios',
    example:
      'Tus invitados reciben un enlace elegante por WhatsApp, ven las fotos de los homenajeados, el horario y abren Google Maps o Waze para llegar sin perderse.',
    points: [
      'Estilos exclusivos para boda, XV años o fiesta de gala.',
      'Cuenta regresiva al gran día, mapa directo e itinerario completo.',
      'Indicaciones de vestimenta y lluvia de sobres sin instalar aplicaciones.',
    ],
  },
  {
    name: 'Aurevia Guest',
    title: 'Organiza a tus invitados sin complicaciones.',
    visualKey: 'guest',
    icon: Users,
    eventFit: 'Celebraciones con lista de invitados y mesas asignadas',
    example:
      'Imagina que en tu boda cada familia puede confirmar su asistencia desde WhatsApp y tú puedes consultar todas las respuestas desde un único lugar.',
    points: [
      'Cada familia confirma quiénes asisten y anota alergias o dieta especial.',
      'Organiza las mesas con claridad y evita llamadas de última hora.',
      'Pase de entrada con código QR para recibir rápido en la puerta.',
    ],
  },
  {
    name: 'Aurevia Memories',
    title: 'Todos tus recuerdos en un solo lugar.',
    visualKey: 'memories',
    icon: Camera,
    eventFit: 'Familias que quieren guardar cada momento de la fiesta',
    example:
      'Imagina que durante los XV años de tu hija todos los invitados pueden compartir las fotografías que toman con sus celulares. Al finalizar la celebración podrás encontrar esos recuerdos reunidos en una sola galería.',
    points: [
      'Los invitados escanean el código QR de su mesa y suben fotos sin crear cuentas.',
      'Libro de dedicatorias donde escriben sus buenos deseos y firman en pantalla.',
      'Tú decides qué fotos se muestran y descargas todo el álbum cuando quieras.',
    ],
  },
  {
    name: 'Aurevia Play',
    title: 'Diversión para todos tus invitados.',
    visualKey: 'play',
    icon: Gamepad2,
    eventFit: 'Recepciones alegres donde todas las mesas participan',
    example:
      'Imagina una fiesta donde cada mesa compite por puntos, participa en concursos y vota por sus canciones favoritas.',
    points: [
      'Preguntas sobre los homenajeados, bingo de fotos, ruleta de premios y concursos.',
      'Búsqueda de códigos QR escondidos en el salón para sumar puntos por mesa.',
      'Cabina musical para que tus invitados pidan canciones y voten por ellas.',
    ],
  },
  {
    name: 'Aurevia Live',
    title: 'Lleva la celebración a la pantalla gigante.',
    visualKey: 'live',
    icon: MonitorPlay,
    eventFit: 'Salones con televisor, proyector o pantalla LED',
    example:
      'Durante la cena y el baile, la pantalla del salón cobra vida mostrando las fotos recién tomadas, las dedicatorias, los puntajes de cada mesa y la ruleta de sorteos.',
    points: [
      'Proyecta fotos aprobadas, mensajes de cariño y tabla de puntos en tiempo real.',
      'Cuenta regresiva en pantalla para anunciar la hora loca o el brindis.',
      'Control sencillo desde un computador o tableta, con vista especial para el DJ.',
    ],
  },
];

const EXTRA_EXPERIENCES: Array<{
  badge: string;
  title: string;
  description: string;
  visualKey: ShowcaseVisualKey;
  icon: typeof Disc3;
}> = [
  {
    badge: 'Cabina Musical',
    title: 'Tus invitados eligen el ritmo de la noche.',
    description:
      'Desde su celular proponen canciones y votan por sus favoritas. El DJ ve el ranking en vivo para mantener la pista llena.',
    visualKey: 'dj',
    icon: Disc3,
  },
  {
    badge: 'Recuerdos Digitales',
    title: 'Un álbum privado con fotos y dedicatorias firmadas.',
    description:
      'Cada fotografía y mensaje de cariño queda guardado en un álbum elegante para revivir la celebración en familia.',
    visualKey: 'album',
    icon: Heart,
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Cuéntanos cómo será tu evento.',
    description:
      'Eliges el tipo de celebración, la fecha aproximada y los servicios que quieres incluir. En minutos obtienes una cotización clara en pesos colombianos.',
    image: '/images/steps/step-1-cuentanos.jpg',
    alt: 'Pareja planeando los detalles de su celebración en una mesa luminosa',
  },
  {
    step: '02',
    title: 'Personalizamos tu experiencia.',
    description:
      'Adaptamos tu invitación con tus fotografías, colores, horario, ubicación, lista de invitados y actividades para que refleje el estilo de tu fiesta.',
    image: '/images/steps/step-2-personalizamos.jpg',
    alt: 'Invitación digital elegante junto a detalles botánicos y cinta champaña',
  },
  {
    step: '03',
    title: 'Comparte tu invitación.',
    description:
      'Envías el enlace personalizado por WhatsApp a cada familia o invitado. Ellos confirman su asistencia en segundos desde su celular, sin descargar nada.',
    image: '/images/steps/step-3-comparte.jpg',
    alt: 'Madre e hija compartiendo la invitación digital desde su celular',
  },
  {
    step: '04',
    title: 'Disfruta tu celebración.',
    description:
      'El día de la fiesta tus invitados ubican su mesa, suben fotos, participan en juegos por puntos, piden música y ven los mejores momentos en pantalla.',
    image: '/images/steps/step-4-disfruta.jpg',
    alt: 'Invitados celebrando y tomando fotografías en una cena con velas',
  },
  {
    step: '05',
    title: 'Conserva tus recuerdos.',
    description:
      'Al terminar el evento encuentras reunidas todas las fotografías y dedicatorias en un álbum privado, listo para ver en familia y descargar completo.',
    image: '/images/steps/step-5-conserva.jpg',
    alt: 'Pareja disfrutando de los recuerdos fotográficos de su evento en casa',
  },
];

const DEMO_HIGHLIGHTS = [
  {
    slug: 'boda-valeria-alejandro',
    shortPath: '/boda',
    category: 'Boda · Romantic Cinema',
    title: 'Valeria & Alejandro',
    cover: '/images/editorial/demo-wedding-cover.jpg',
    description:
      'Prueba la apertura con sobre sellado, confirma tu asistencia en familia, consulta tu mesa y sube fotos de la ceremonia.',
    cta: 'Vive la experiencia de una boda',
    bg: 'bg-[#FAF8F3] text-[#202320] border-[#EDE5D8]',
    btn: 'bg-[#193B32] text-[#FAF8F3] hover:bg-[#235044]',
  },
  {
    slug: 'xv-isabella',
    shortPath: '/xv',
    category: 'Mis XV Años · Royal Fantasy',
    title: 'Los XV de Isabella',
    cover: '/images/editorial/demo-xv-cover.jpg',
    description:
      'Vive la revelación esmeralda, responde preguntas sobre la quinceañera, juega bingo fotográfico y gira la ruleta de premios.',
    cta: 'Descubre unos XV años diferentes',
    bg: 'bg-[#193B32] text-[#FAF8F3] border-[#193B32]',
    btn: 'bg-[#B99A61] text-[#193B32] hover:bg-[#FAF8F3]',
  },
  {
    slug: 'cumpleanos-golden-night',
    shortPath: '/cumpleanos',
    category: 'Cumpleaños & Gala · Golden Night',
    title: 'Golden Night · 40 Años',
    cover: '/images/editorial/demo-birthday-cover.jpg',
    description:
      'Explora una fiesta nocturna en grafito y oro con competencia por mesas, pedidos de canciones y pantalla gigante en vivo.',
    cta: 'Explora una celebración de cumpleaños',
    bg: 'bg-[#161922] text-[#FAF8F3] border-[#2C3140]',
    btn: 'bg-[#D4AF37] text-[#0C0E12] hover:bg-[#FAF8F3]',
  },
];

function formatStorageLabel(bytes: number): string {
  if (bytes >= 1073741824) {
    const gb = bytes / 1073741824;
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB para fotos y recuerdos`;
  }
  const mb = Math.round(bytes / 1048576);
  return `${mb} MB de almacenamiento`;
}

const FAQS = [
  {
    q: '¿Los invitados deben descargar alguna aplicación o crear cuentas?',
    a: 'No. Todas las experiencias de AUREVIA funcionan directamente desde el navegador del celular (iPhone o Android) al abrir el enlace por WhatsApp o escanear un código QR.',
  },
  {
    q: '¿Cómo se comparte una invitación?',
    a: 'Te entregamos enlaces personalizados para cada familia o invitado, además de un enlace general. Solo los copias y los envías por WhatsApp, correo electrónico o redes sociales.',
  },
  {
    q: '¿Cómo se confirma la asistencia?',
    a: 'Cada invitado abre su enlace, selecciona quiénes de su grupo asistirán dentro de los cupos asignados, puede escribir alergias o preferencias de comida y envía su respuesta en segundos. Tú ves todas las confirmaciones en un solo lugar.',
  },
  {
    q: '¿Cómo funcionan los códigos QR?',
    a: 'Cada invitado confirmado recibe su pase con código QR para agilizar el ingreso en recepción. Además, puedes imprimir códigos QR para colocar en las mesas y que los invitados suban fotos o entren a los juegos con solo apuntar la cámara.',
  },
  {
    q: '¿Cómo se comparten fotografías?',
    a: 'Al escanear el código QR de su mesa o entrar a la sección de recuerdos, los invitados eligen fotos de su galería o toman una al instante. Si activas la revisión previa, ninguna foto se publica sin tu aprobación.',
  },
  {
    q: '¿Cómo funcionan los juegos?',
    a: 'Desde sus propios celulares, los invitados responden preguntas sobre los homenajeados, completan retos de bingo fotográfico, giran la ruleta de premios, compiten en tabla de puntos por mesas y votan por canciones.',
  },
  {
    q: '¿Qué sucede si no hay internet en el lugar?',
    a: 'Las funciones en vivo (subir fotografías, juegos interactivos y pantalla gigante) necesitan conexión a internet en el salón y en los celulares. Si la señal móvil es baja en la finca o hacienda, recomendamos conectar los equipos y celulares al Wi-Fi del lugar.',
  },
  {
    q: '¿Cuánto tiempo se conservan las fotografías?',
    a: 'Tus fotos y dedicatorias permanecen disponibles durante toda la vigencia de tu plan (entre 90 y 365 días según el paquete elegido) para que las disfrutes en familia y descargues todo el álbum antes del cierre.',
  },
  {
    q: '¿Qué incluye cada paquete?',
    a: 'Todos los planes incluyen la invitación digital y la gestión de invitados. A medida que subes de plan se agregan el álbum colaborativo de fotos y firmas (Memories), los juegos y cabina musical (Experience) y la pantalla gigante en vivo (Signature).',
  },
  {
    q: '¿Qué equipos audiovisuales se necesitan para la pantalla gigante?',
    a: 'Solo necesitas un computador o tableta conectado por cable HDMI o de forma inalámbrica al televisor, proyector o pantalla LED del salón, junto con conexión estable a internet.',
  },
  {
    q: '¿Cómo puedo contratar?',
    a: 'Calcula tu propuesta en el cotizador de esta página, descarga tu resumen en PDF si lo deseas y envíanos un mensaje por WhatsApp. Confirmamos la disponibilidad de tu fecha y apartamos tu evento con un anticipo por transferencia bancaria, Nequi o Daviplata.',
  },
  {
    q: '¿Cómo solicito soporte si necesito ayuda?',
    a: 'Te acompañamos por WhatsApp durante toda la preparación de tu evento. Si además deseas respaldo en vivo el día de la fiesta para probar la pantalla y el sonido, puedes sumar el acompañamiento técnico remoto en tu cotización.',
  },
];

export function HomePage() {
  usePageSeo({
    title: 'AUREVIA — Tu celebración comienza con una invitación y termina con recuerdos inolvidables',
    description:
      'Invitaciones digitales personalizadas en Colombia, confirmación de asistencia por WhatsApp, álbum de fotos de tus invitados, juegos, música y pantalla gigante para bodas, XV años y cumpleaños.',
    canonicalPath: '/',
  });

  const packagesQuery = useQuery({
    queryKey: ['commercial', 'packages', 'public'],
    queryFn: () => listCommercialPackages(false),
  });

  const addonsQuery = useQuery({
    queryKey: ['commercial', 'addons', 'public'],
    queryFn: listCommercialAddons,
  });

  const [searchParams] = useSearchParams();
  const pkgParam = searchParams.get('pkg');

  const packages = packagesQuery.data ?? [];
  const addons = addonsQuery.data ?? [];

  const [selectedPkgId, setSelectedPkgId] = useState('');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [eventType, setEventType] = useState('wedding');
  const [eventDate, setEventDate] = useState('');
  const [guestCount, setGuestCount] = useState(120);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountCop: number;
    extraBenefit: string;
  } | null>(null);
  const [quoteResult, setQuoteResult] = useState<{
    quoteCode: string;
    packageName: string;
    totalCop: number;
  } | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [submittingQuote, setSubmittingQuote] = useState(false);

  useEffect(() => {
    if (!selectedPkgId && packages.length > 0) {
      const preferred =
        (pkgParam ? packages.find((p) => p.code === pkgParam) : undefined) ??
        packages.find((p) => p.code === 'experience') ??
        packages[0];
      setSelectedPkgId(preferred.id);
    }
  }, [packages, selectedPkgId, pkgParam]);

  const activePkg = packages.find((p) => p.id === selectedPkgId);
  const resolveDisplayPlan = (pkg: CommercialPackage) => {
    const spec = RESTRUCTURED_PLANS[pkg.code as PlanCode];
    const isLegacyName = ['essential', 'memories', 'experience', 'signature'].includes(
      pkg.name.toLowerCase(),
    );
    return {
      name: spec && isLegacyName ? spec.displayName : pkg.name,
      priceCop: spec && isLegacyName ? spec.priceCop : pkg.price_cop,
      tagline: spec?.tagline ?? pkg.tagline,
      idealFor: spec?.idealFor ?? '',
      maxGuests: spec && isLegacyName ? spec.maxGuests : pkg.max_guests,
      storageLabel: spec
        ? spec.storageGb >= 1
          ? `${spec.storageGb} GB para fotos`
          : 'Fotos de portada'
        : formatStorageLabel(pkg.storage_quota_bytes),
      galleryDays: spec?.galleryDaysAfterEvent ?? 0,
      validityDays: spec?.invitationValidityDays ?? pkg.validity_days,
      deliveryHours: spec?.deliveryHours ?? '24 a 48 horas hábiles',
      adjustmentRounds: spec?.adjustmentRounds ?? 2,
      features: spec?.features ?? pkg.features ?? [],
      recommended: pkg.code === 'experience',
    };
  };

  const addonsSum = addons
    .filter((a) => selectedAddons.includes(a.id))
    .reduce((acc, a) => acc + a.price_cop, 0);
  const activePlanDisplay = activePkg ? resolveDisplayPlan(activePkg) : null;
  const estimatedTotal = Math.max(
    0,
    (activePlanDisplay?.priceCop ?? 0) + addonsSum - (appliedPromo?.discountCop ?? 0),
  );

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleQuoteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPkgId) return;
    setSubmittingQuote(true);
    setQuoteError(null);
    try {
      const res = await createVerifiedQuote({
        packageId: selectedPkgId,
        addonIds: selectedAddons,
        eventType,
        eventDate: eventDate || null,
        guestCount,
        contactName,
        contactPhone,
        discountCop: appliedPromo?.discountCop ?? 0,
      });
      setQuoteResult({
        quoteCode: res.quote.quote_code,
        packageName: res.package_name,
        totalCop: res.total_cop,
      });
    } catch (err) {
      setQuoteError(
        err instanceof Error ? err.message : 'No fue posible registrar la cotización.',
      );
    } finally {
      setSubmittingQuote(false);
    }
  };

  const downloadQuotePdf = () => {
    if (!quoteResult) return;
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text('AUREVIA · Propuesta Comercial', 20, 24);
    doc.setFontSize(11);
    doc.text(`Código de Cotización: ${quoteResult.quoteCode}`, 20, 36);
    doc.text(`Cliente: ${contactName || 'Por definir'}`, 20, 44);
    doc.text(`Teléfono: ${contactPhone || 'Por definir'}`, 20, 52);
    doc.text(`Tipo de evento: ${eventType} · Invitados estimados: ${guestCount}`, 20, 60);
    doc.text(`Paquete seleccionado: ${quoteResult.packageName}`, 20, 72);
    if (selectedAddons.length > 0) {
      const names = addons
        .filter((a) => selectedAddons.includes(a.id))
        .map((a) => a.name)
        .join(', ');
      doc.text(`Servicios adicionales: ${names}`, 20, 80, { maxWidth: 170 });
    }
    doc.setFontSize(14);
    doc.text(`Inversión Total: ${formatCop(quoteResult.totalCop)}`, 20, 102);
    doc.setFontSize(9);
    doc.text(
      'Propuesta informativa sujeta a disponibilidad de fecha y confirmación de anticipo.',
      20,
      116,
    );
    doc.save(`Cotizacion-${quoteResult.quoteCode}.pdf`);
  };

  const whatsappText = quoteResult
    ? `Hola AUREVIA, generé la cotización ${quoteResult.quoteCode} para mi evento (${eventType}, ${guestCount} invitados) con el paquete ${quoteResult.packageName} por ${formatCop(quoteResult.totalCop)}. Quisiera confirmar disponibilidad.`
    : `Hola AUREVIA, me interesa conocer más sobre las invitaciones y experiencias para mi celebración.`;
  const whatsappUrl = `https://wa.me/573000000000?text=${encodeURIComponent(whatsappText)}`;

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#202320]">
      {/* Navegación Editorial */}
      <header className="sticky top-0 z-40 border-b border-[#EDE5D8] bg-[#FAF8F3]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3.5">
          <Link to="/" aria-label="AUREVIA Inicio" className="anim-subtle_fade">
            <AureviaLogo variant="dark" size="md" />
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#585E58] lg:flex">
            <a href="#servicios" className="transition hover:text-[#193B32]">
              Servicios
            </a>
            <a href="#como-funciona" className="transition hover:text-[#193B32]">
              Cómo funciona
            </a>
            <a href="#paquetes" className="transition hover:text-[#193B32]">
              Planes y Precios
            </a>
            <a href="#cotizador" className="transition hover:text-[#193B32]">
              Cotizar
            </a>
            <a href="#preguntas" className="transition hover:text-[#193B32]">
              Preguntas
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden xl:flex items-center gap-2">
              <AmbientAudioControl mood="commercial" />
              <EffectsToggleButton />
            </div>
            <Link
              to="/experiencias"
              className="hidden rounded-full border border-[#193B32]/25 px-4 py-2 text-xs font-semibold text-[#193B32] transition hover:bg-[#EDE5D8]/60 sm:inline-block"
            >
              Ver Ejemplos
            </Link>
            <Link
              to="/admin/login"
              className="rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F3] transition hover:bg-[#235044]"
            >
              Ingresar a mi Evento
            </Link>
          </div>
        </div>
      </header>

      {/* Portada Publicitaria Cinematográfica */}
      <section className="relative overflow-hidden bg-[#193B32] text-[#FAF8F3]">
        {/* Capa 1: Fotografía editorial con movimiento lento Ken Burns */}
        <div className="absolute inset-0 overflow-hidden">
          <img
            src="/images/editorial/hero-celebration.jpg"
            alt="Celebración elegante iluminada con velas y detalles dorados"
            className="anim-ken_burns h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F251F]/95 via-[#193B32]/85 to-[#193B32]/65" />
        </div>

        {/* Capa 2: Iluminación ambiental y partículas doradas */}
        <AmbientGlow color="rgba(185, 154, 97, 0.28)" position="top" />
        <CinematicLight intensity="soft" />
        <GoldenDust density={22} color="212, 175, 55" />

        <div className="relative z-10 mx-auto max-w-6xl px-5 pb-20 pt-14 sm:pb-28 sm:pt-24">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <p className="anim-subtle_fade inline-flex items-center gap-2 rounded-full border border-[#B99A61]/40 bg-black/20 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B99A61] backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                Bodas · XV Años · Cumpleaños · Eventos Especiales
              </p>

              <h1 className="anim-editorial_reveal font-serif text-4xl font-semibold leading-[1.06] text-white sm:text-5xl lg:text-6xl">
                Tu celebración comienza con una invitación y termina con{' '}
                <span className="italic text-[#B99A61]">recuerdos inolvidables.</span>
              </h1>

              <p className="anim-subtle_fade max-w-xl text-base leading-relaxed text-[#EDE5D8]/95">
                Invitaciones digitales personalizadas, fotografías compartidas por tus invitados, juegos, música y experiencias que hacen de tu evento algo diferente.
              </p>

              <div className="anim-subtle_fade flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#como-funciona"
                  className="inline-flex items-center gap-2 rounded-full bg-[#B99A61] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-[#193B32] shadow-lg transition duration-300 hover:-translate-y-0.5 hover:bg-[#FAF8F3]"
                >
                  Descubre cómo funciona
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  to="/experiencias"
                  className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:bg-white/20"
                >
                  Ver ejemplos de eventos
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 xl:hidden">
                <AmbientAudioControl mood="commercial" dark />
                <EffectsToggleButton dark />
              </div>
            </div>

            {/* Capa 3: Composición Editorial con Parallax suave */}
            <div className="lg:col-span-5">
              <SoftParallax speed={0.05}>
                <MetallicShine className="group rounded-[2rem]">
                  <div className="rounded-[2rem] border border-[#B99A61]/40 bg-[#0F251F]/80 p-7 text-[#FAF8F3] shadow-2xl backdrop-blur-md sm:p-8">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#B99A61]">
                      SIN DESCARGAS. SIN COMPLICACIONES.
                    </p>
                    <h2 className="mt-3 font-serif text-2xl font-semibold leading-snug text-white sm:text-3xl">
                      Una celebración donde todos pueden participar.
                    </h2>
                    <p className="mt-3 text-xs leading-relaxed text-[#EDE5D8]/90">
                      Tus invitados podrán confirmar su asistencia, encontrar su mesa, compartir fotografías, participar en juegos y votar por sus canciones favoritas. Todo desde su celular.
                    </p>
                    <div className="mt-6 space-y-3 border-t border-white/15 pt-5 text-xs text-[#EDE5D8]">
                      <div className="flex items-center justify-between">
                        <span>Antes de la celebración</span>
                        <span className="font-serif text-sm italic text-[#B99A61]">
                          Invita y organiza
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Durante la celebración</span>
                        <span className="font-serif text-sm italic text-[#B99A61]">
                          Comparte y disfruta
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Después de la celebración</span>
                        <span className="font-serif text-sm italic text-[#B99A61]">
                          Revive tus recuerdos
                        </span>
                      </div>
                    </div>
                  </div>
                </MetallicShine>
              </SoftParallax>
            </div>
          </div>
        </div>
      </section>

      {/* Publicidad de los Servicios — Composiciones Editoriales Alternadas */}
      <section id="servicios" className="relative overflow-hidden border-b border-[#EDE5D8] bg-[#FDFCF9] py-20">
        <SilkMotion tone="ivory" />

        <div className="relative z-10 mx-auto max-w-6xl px-5">
          <RevealOnScroll variant="fade-up">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#826735]">
                Nuestros Servicios
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#193B32] sm:text-5xl">
                Todo lo que puedes incluir en tu celebración
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#585E58]">
                Elige solo la invitación o combina confirmación de asistencia, álbum de fotos, juegos y pantalla gigante según lo que sueñes para tu fiesta.
              </p>
            </div>
          </RevealOnScroll>

          <div className="mt-14 space-y-12">
            {PRODUCTS.map((prod, idx) => {
              const Icon = prod.icon;
              const reverse = idx % 2 === 1;
              return (
                <RevealOnScroll
                  key={prod.name}
                  variant={reverse ? 'slide-right' : 'slide-left'}
                  durationMs={750}
                >
                  <article className="grid items-center gap-8 rounded-[2rem] border border-[#EDE5D8] bg-white p-6 shadow-luxury transition duration-500 hover:border-[#B99A61]/60 sm:p-8 lg:grid-cols-12">
                    <div className={`space-y-4 lg:col-span-6 ${reverse ? 'lg:order-2' : ''}`}>
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EDE5D8]/70 text-[#193B32]">
                          <Icon className="h-5 w-5" strokeWidth={1.6} />
                        </span>
                        <span className="rounded-full bg-[#EDE5D8] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#193B32]">
                          {prod.name}
                        </span>
                      </div>

                      <h3 className="font-serif text-3xl font-semibold leading-snug text-[#193B32]">
                        {prod.title}
                      </h3>

                      <p className="rounded-2xl border border-[#EDE5D8] bg-[#FAF8F3] p-4 text-xs leading-relaxed text-[#585E58]">
                        {prod.example}
                      </p>

                      <ul className="space-y-2 text-xs leading-relaxed text-[#585E58]">
                        {prod.points.map((pt) => (
                          <li key={pt} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#193B32]" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>

                      <p className="border-t border-[#EDE5D8] pt-3 text-[11px] text-[#585E58]">
                        Ideal para: <strong className="text-[#202320]">{prod.eventFit}</strong>
                      </p>
                    </div>

                    <div className={`lg:col-span-6 ${reverse ? 'lg:order-1' : ''}`}>
                      <ServiceShowcaseVisual kind={prod.visualKey} />
                    </div>
                  </article>
                </RevealOnScroll>
              );
            })}
          </div>

          {/* Experiencias complementarias: Cabina DJ y Recuerdos Digitales */}
          <div className="mt-12 grid gap-8 md:grid-cols-2">
            {EXTRA_EXPERIENCES.map((exp, idx) => {
              const Icon = exp.icon;
              return (
                <RevealOnScroll
                  key={exp.badge}
                  variant="scale-subtle"
                  delayMs={idx * 120}
                >
                  <div className="flex h-full flex-col justify-between gap-5 rounded-[2rem] border border-[#EDE5D8] bg-white p-6 shadow-luxury sm:p-7">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-[#EDE5D8] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#193B32]">
                          {exp.badge}
                        </span>
                        <Icon className="h-5 w-5 text-[#826735]" />
                      </div>
                      <h3 className="mt-3 font-serif text-2xl font-semibold text-[#193B32]">
                        {exp.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#585E58]">
                        {exp.description}
                      </p>
                    </div>
                    <ServiceShowcaseVisual kind={exp.visualKey} />
                  </div>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cómo Funciona — 5 Pasos Visuales */}
      <section id="como-funciona" className="relative overflow-hidden mx-auto max-w-6xl px-5 py-20">
        <RevealOnScroll variant="fade-up">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#826735]">
              Paso a Paso
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#193B32] sm:text-5xl">
              Cómo funciona AUREVIA para tu evento
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#585E58]">
              Te acompañamos desde la primera idea hasta el día después de la fiesta, para que tú solo te dediques a disfrutar con los tuyos.
            </p>
          </div>
        </RevealOnScroll>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item, idx) => (
            <RevealOnScroll
              key={item.step}
              variant={idx % 2 === 0 ? 'fade-up' : 'scale-subtle'}
              delayMs={idx * 90}
            >
              <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#EDE5D8] bg-white shadow-sm transition duration-500 hover:-translate-y-1 hover:border-[#B99A61]/70 hover:shadow-luxury">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EDE5D8]">
                  <img
                    src={item.image}
                    alt={item.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105"
                  />
                  <span className="absolute left-4 top-4 rounded-full bg-[#193B32]/90 px-3 py-1 font-serif text-xs font-semibold text-[#FAF8F3] backdrop-blur-sm">
                    Paso {item.step}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-serif text-xl font-semibold text-[#193B32]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#585E58]">
                    {item.description}
                  </p>
                </div>
              </article>
            </RevealOnScroll>
          ))}
        </div>
      </section>

      {/* Demostraciones Interactivas */}
      <section className="relative overflow-hidden border-y border-[#EDE5D8] bg-[#FDFCF9] py-20">
        <CrystalLight />
        <div className="relative z-10 mx-auto max-w-6xl px-5">
          <RevealOnScroll variant="fade-up">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#826735]">
                  Pruébalo Tú Mismo
                </p>
                <h2 className="mt-2 font-serif text-3xl font-semibold text-[#193B32] sm:text-5xl">
                  Explora tres celebraciones reales de ejemplo
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#585E58]">
                  Entra como si fueras un invitado: vive su apertura cinematográfica, confirma asistencia, sube una foto de prueba, juega en vivo y mira cómo reacciona la pantalla gigante.
                </p>
              </div>
              <Link
                to="/experiencias"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#193B32] underline hover:text-[#826735]"
              >
                Ver galería completa de ejemplos
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </RevealOnScroll>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {DEMO_HIGHLIGHTS.map((demo, idx) => (
              <RevealOnScroll key={demo.slug} variant="curtain" delayMs={idx * 100}>
                <MetallicShine className="group h-full rounded-3xl">
                  <div
                    className={`flex h-full flex-col justify-between overflow-hidden rounded-3xl border shadow-sm transition duration-500 hover:-translate-y-1 hover:shadow-luxury ${demo.bg}`}
                  >
                    <div>
                      <div className="aspect-[4/3] overflow-hidden">
                        <img
                          src={demo.cover}
                          alt={demo.title}
                          loading="lazy"
                          className="h-full w-full object-cover object-top transition-transform duration-1000 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-6 pb-2">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-75">
                          {demo.category}
                        </p>
                        <h3 className="mt-2 font-serif text-2xl font-semibold">{demo.title}</h3>
                        <p className="mt-3 text-xs leading-relaxed opacity-85">
                          {demo.description}
                        </p>
                      </div>
                    </div>
                    <div className="p-6 pt-4">
                      <Link
                        to={demo.shortPath}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-center text-xs font-bold transition ${demo.btn}`}
                      >
                        {demo.cta}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </MetallicShine>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* Paquetes Comerciales (Precios desde Base de Datos) */}
      <section id="paquetes" className="mx-auto max-w-6xl px-5 py-20">
        <RevealOnScroll variant="fade-up">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#826735]">
              Planes y Precios en Colombia
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#193B32] sm:text-5xl">
              Elige el plan ideal para tu celebración
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#585E58]">
              Pago único por evento, sin mensualidades ocultas. Todos los planes incluyen acompañamiento para dejar tu evento listo.
            </p>
          </div>
        </RevealOnScroll>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {packages.map((pkg, idx) => {
            const plan = resolveDisplayPlan(pkg);
            const isHighlighted = plan.recommended;
            return (
              <RevealOnScroll key={pkg.id} variant="fade-up" delayMs={idx * 80}>
                <div
                  className={`flex h-full flex-col justify-between rounded-3xl border p-6 transition duration-300 hover:-translate-y-1 ${
                    isHighlighted
                      ? 'border-[#193B32] bg-[#193B32] text-[#FAF8F3] shadow-luxury'
                      : 'border-[#EDE5D8] bg-white text-[#202320] hover:border-[#B99A61]/60'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-[11px] font-semibold uppercase tracking-[0.2em] ${
                          isHighlighted ? 'text-[#B99A61]' : 'text-[#826735]'
                        }`}
                      >
                        {plan.name}
                      </p>
                      {isHighlighted && (
                        <span className="rounded-full bg-[#B99A61] px-2.5 py-0.5 text-[10px] font-bold text-[#193B32]">
                          Recomendado
                        </span>
                      )}
                    </div>
                    <p className="mt-3 font-serif text-4xl font-semibold">
                      {formatCop(plan.priceCop)}
                    </p>
                    <p
                      className={`mt-2 text-xs leading-relaxed ${
                        isHighlighted ? 'text-[#EDE5D8]' : 'text-[#585E58]'
                      }`}
                    >
                      {plan.tagline}
                    </p>

                    {/* Límites claros y verificables */}
                    <div
                      className={`mt-4 space-y-1 rounded-2xl p-3 text-[11px] ${
                        isHighlighted ? 'bg-white/10 text-[#FAF8F3]' : 'bg-[#FAF8F3] text-[#202320]'
                      }`}
                    >
                      <p>
                        <strong>Capacidad:</strong> Hasta {plan.maxGuests} invitados
                      </p>
                      <p>
                        <strong>Espacio:</strong> {plan.storageLabel}
                      </p>
                      <p>
                        <strong>Galería:</strong>{' '}
                        {plan.galleryDays > 0
                          ? `${plan.galleryDays} días tras el evento`
                          : `${plan.validityDays} días de invitación`}
                      </p>
                      <p>
                        <strong>Entrega:</strong> {plan.deliveryHours} · {plan.adjustmentRounds} rondas de ajustes
                      </p>
                    </div>

                    <ul className="mt-5 space-y-2.5 text-xs leading-relaxed">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              isHighlighted ? 'text-[#B99A61]' : 'text-[#193B32]'
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7 space-y-2">
                    {plan.idealFor && (
                      <p
                        className={`mb-2 text-[11px] leading-relaxed ${
                          isHighlighted ? 'text-[#EDE5D8]/80' : 'text-[#585E58]'
                        }`}
                      >
                        {plan.idealFor}
                      </p>
                    )}
                    <a
                      href="#cotizador"
                      onClick={() => setSelectedPkgId(pkg.id)}
                      className={`block rounded-full py-2.5 text-center text-xs font-semibold uppercase tracking-wider transition ${
                        isHighlighted
                          ? 'bg-[#B99A61] text-[#193B32] hover:bg-[#FAF8F3]'
                          : 'bg-[#193B32] text-[#FAF8F3] hover:bg-[#235044]'
                      }`}
                    >
                      Solicitar cotización
                    </a>
                    <Link
                      to={
                        plan.name.toLowerCase() === 'invita' || pkg.code === 'essential' || pkg.code === 'invita'
                          ? '/demo/invita/xv-glam'
                          : '/experiencias'
                      }
                      className={`block rounded-full border py-2 text-center text-[11px] font-semibold transition ${
                        isHighlighted
                          ? 'border-white/25 text-[#FAF8F3] hover:bg-white/10'
                          : 'border-[#EDE5D8] text-[#193B32] hover:bg-[#FAF8F3]'
                      }`}
                    >
                      {plan.name.toLowerCase() === 'invita' || pkg.code === 'essential' || pkg.code === 'invita'
                        ? 'Ver invitación de ejemplo'
                        : 'Probar demostración'}
                    </Link>
                  </div>
                </div>
              </RevealOnScroll>
            );
          })}
        </div>

        {/* Tabla Comparativa de Funcionalidades */}
        <div className="mt-14 overflow-hidden rounded-3xl border border-[#EDE5D8] bg-white shadow-sm">
          <div className="border-b border-[#EDE5D8] bg-[#FAF8F3] px-6 py-4">
            <h3 className="font-serif text-2xl font-semibold text-[#193B32]">
              Comparación detallada de funcionalidades
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#EDE5D8] bg-[#FDFCF9] text-[11px] uppercase tracking-wider text-[#826735]">
                  <th className="px-5 py-3.5 font-semibold">Beneficio o capacidad</th>
                  <th className="px-4 py-3.5 font-semibold">Invita</th>
                  <th className="px-4 py-3.5 font-semibold">Recuerda</th>
                  <th className="px-4 py-3.5 font-bold text-[#193B32]">Celebra (Recomendado)</th>
                  <th className="px-4 py-3.5 font-semibold">Impresiona</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE5D8]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.label} className="hover:bg-[#FAF8F3]/60">
                    <td className="px-5 py-3 font-medium text-[#202320]">{row.label}</td>
                    <td className="px-4 py-3 text-[#585E58]">{row.invita}</td>
                    <td className="px-4 py-3 text-[#585E58]">{row.recuerda}</td>
                    <td className="bg-[#193B32]/5 px-4 py-3 font-semibold text-[#193B32]">{row.celebra}</td>
                    <td className="px-4 py-3 text-[#585E58]">{row.impresiona}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#EDE5D8] bg-[#FAF8F3] px-6 py-4 text-[11px] text-[#585E58]">
            <p className="font-semibold text-[#193B32]">Condiciones comerciales claras:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {COMMERCIAL_EXCLUSIONS.map((exc) => (
                <li key={exc}>{exc}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Crea tu propia experiencia (Servicios Independientes) */}
        <div className="mt-12">
          <CustomExperienceBuilder
            onSelectRecommendedPackage={(code) => {
              const target = packages.find((p) => p.code === code);
              if (target) setSelectedPkgId(target.id);
            }}
            onPromoApplied={setAppliedPromo}
          />
        </div>

        <p className="mt-6 text-center text-xs text-[#585E58]">
          ¿Tienes más invitados o necesitas más espacio para fotos? Puedes ampliar la capacidad fácilmente en el cotizador de abajo.
        </p>
      </section>

      {/* Cotizador Interactivo */}
      <section id="cotizador" className="relative overflow-hidden border-y border-[#EDE5D8] bg-[#EDE5D8]/45 py-20">
        <GoldenBokeh count={4} tone="warm" />
        <div className="relative z-10 mx-auto max-w-4xl px-5">
          <RevealOnScroll variant="scale-subtle">
            <div className="rounded-[2rem] border border-[#EDE5D8] bg-[#FDFCF9] p-7 shadow-luxury sm:p-10">
              <div className="text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#826735]">
                  Cotizador en Línea
                </p>
                <h2 className="mt-1 font-serif text-3xl font-semibold text-[#193B32] sm:text-4xl">
                  Calcula el valor para tu evento
                </h2>
                <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-[#585E58]">
                  Selecciona tu celebración y recibe al instante tu propuesta en PDF lista para compartir por WhatsApp.
                </p>
              </div>

              <form onSubmit={handleQuoteSubmit} className="mt-8 grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#202320]">
                    Tipo de celebración
                  </label>
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="w-full rounded-xl border border-[#EDE5D8] bg-white px-3.5 py-2.5 text-sm"
                  >
                    <option value="wedding">Boda</option>
                    <option value="quinceanera">Mis XV Años</option>
                    <option value="birthday_vip">Cumpleaños / Aniversario</option>
                    <option value="corporate">Evento Empresarial</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#202320]">
                    Plan elegido
                  </label>
                  <select
                    value={selectedPkgId}
                    onChange={(e) => setSelectedPkgId(e.target.value)}
                    className="w-full rounded-xl border border-[#EDE5D8] bg-white px-3.5 py-2.5 text-sm"
                  >
                    {packages.map((p) => {
                      const dp = resolveDisplayPlan(p);
                      return (
                        <option key={p.id} value={p.id}>
                          {dp.name} — {formatCop(dp.priceCop)}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#202320]">
                    Fecha aproximada del evento
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full rounded-xl border border-[#EDE5D8] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#202320]">
                    ¿Cuántos invitados esperas?
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={2000}
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#EDE5D8] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#202320]">
                    Tu nombre *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Ej. Valeria Gómez"
                    className="w-full rounded-xl border border-[#EDE5D8] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#202320]">
                    Tu número de WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="Ej. +57 300 123 4567"
                    className="w-full rounded-xl border border-[#EDE5D8] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>

                {addons.length > 0 && (
                  <div className="sm:col-span-2">
                    <p className="mb-2 text-xs font-semibold text-[#202320]">
                      Opciones adicionales (si las necesitas):
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {addons.map((a) => {
                        const active = selectedAddons.includes(a.id);
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => toggleAddon(a.id)}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                              active
                                ? 'border-[#193B32] bg-[#193B32]/5 font-semibold text-[#193B32]'
                                : 'border-[#EDE5D8] bg-white text-[#585E58]'
                            }`}
                          >
                            <span>{a.name}</span>
                            <span className="shrink-0 font-mono font-bold">
                              +{formatCop(a.price_cop)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EDE5D8] pt-5 sm:col-span-2">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#585E58]">
                      Inversión Total Estimada
                    </p>
                    <p className="font-serif text-3xl font-semibold text-[#193B32]">
                      {formatCop(estimatedTotal)}
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingQuote}
                    className="rounded-full bg-[#193B32] px-7 py-3 text-xs font-semibold uppercase tracking-wider text-[#FAF8F3] transition hover:-translate-y-0.5 hover:bg-[#235044] disabled:opacity-60"
                  >
                    {submittingQuote ? 'Calculando propuesta...' : 'Crear mi Cotización'}
                  </button>
                </div>
              </form>

              {quoteError && (
                <p className="mt-4 text-xs font-semibold text-rose-700">{quoteError}</p>
              )}

              {quoteResult && (
                <div className="mt-6 rounded-2xl border border-[#193B32]/25 bg-[#EDE5D8]/50 p-5">
                  <p className="text-xs font-semibold text-[#193B32]">
                    Propuesta lista: <strong>{quoteResult.quoteCode}</strong> · Total:{' '}
                    <strong>{formatCop(quoteResult.totalCop)}</strong>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={downloadQuotePdf}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F3]"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      Descargar Propuesta en PDF
                    </button>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#193B32] bg-white px-4 py-2 text-xs font-semibold text-[#193B32]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Enviar por WhatsApp
                    </a>
                  </div>
                </div>
              )}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* Preguntas Frecuentes */}
      <section id="preguntas" className="mx-auto max-w-4xl px-5 py-20">
        <RevealOnScroll variant="fade-up">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#826735]">
              Resolvemos tus Dudas
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#193B32] sm:text-4xl">
              Preguntas Frecuentes
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-[#585E58]">
              Todo lo que necesitas saber antes de contratar tu invitación y experiencia digital.
            </p>
          </div>
        </RevealOnScroll>

        <div className="mt-10 space-y-3">
          {FAQS.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl border border-[#EDE5D8] bg-white p-5 text-xs transition hover:border-[#B99A61]/60"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-[#193B32]">
                <span className="text-sm leading-snug">{item.q}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-[#826735] transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 leading-relaxed text-[#585E58]">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Footer Editorial */}
      <footer className="border-t border-[#EDE5D8] bg-[#193B32] px-5 py-10 text-[#FAF8F3]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <AureviaLogo variant="light" size="sm" />
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-[#EDE5D8]">
            <Link to="/demo" className="hover:text-white">
              Ver Ejemplos
            </Link>
            <Link to="/privacidad" className="hover:text-white">
              Privacidad y Datos
            </Link>
            <Link to="/terminos" className="hover:text-white">
              Términos del Servicio
            </Link>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="hover:text-white">
              Hablar por WhatsApp
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
