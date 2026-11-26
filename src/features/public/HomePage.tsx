import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { jsPDF } from 'jspdf';
import {
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  FileDown,
  Gamepad2,
  MailOpen,
  MessageCircle,
  MonitorPlay,
  Sparkles,
  Users,
} from 'lucide-react';
import { AureviaLogo } from '@/components/ui/AureviaLogo';
import {
  createVerifiedQuote,
  formatCop,
  listCommercialAddons,
  listCommercialPackages,
} from '@/features/commercial/api/commercialApi';
import { usePageSeo } from '@/lib/seo';

const PRODUCTS = [
  {
    name: 'Aurevia Invite',
    tagline: 'Invitaciones digitales de estética editorial',
    icon: MailOpen,
    eventFit: 'Bodas, XV Años y Aniversarios VIP',
    tier: 'Desde Essential',
    points: [
      'Tres colecciones curadas: Luxury Classic, Royal Emerald y Golden Night.',
      'Cuenta regresiva en vivo, mapas con Google Maps / Waze y cronograma.',
      'Código de vestimenta, lluvia de sobres y galería previa sin instalar apps.',
    ],
  },
  {
    name: 'Aurevia Guest',
    tagline: 'RSVP privado, mesas y recepción QR',
    icon: Users,
    eventFit: 'Eventos con lista controlada y asignación de mesas',
    tier: 'Desde Essential',
    points: [
      'Enlaces personalizados con token único revocable por familia o invitado.',
      'Confirmación con cupos autorizados, acompañantes y notas alimentarias.',
      'Asignación visual de mesas y check-in digital QR en puerta.',
    ],
  },
  {
    name: 'Aurevia Memories',
    tagline: 'Álbum colaborativo y libro de dedicatorias',
    icon: Camera,
    eventFit: 'Celebraciones que quieren conservar cada ángulo',
    tier: 'Desde Memories',
    points: [
      'Carga móvil directa con QR por mesa o general, sin registro previo.',
      'Libro de firmas manuscritas en pantalla táctil y mensajes aprobados.',
      'Moderación del anfitrión y descarga privada en archivo ZIP.',
    ],
  },
  {
    name: 'Aurevia Play',
    tagline: 'Competencias y juegos en vivo desde el celular',
    icon: Gamepad2,
    eventFit: 'Recepciones dinámicas con interacción por mesas',
    tier: 'Desde Experience',
    points: [
      'Trivia Live con temporizador en servidor, Batalla de Mesas y Bingo 3×3.',
      'Ruleta VIP gratuita, Cabina DJ con votaciones, Live Buzzer y QR Hunter.',
      'Ranking individual y por mesas con anti-duplicados en PostgreSQL.',
    ],
  },
  {
    name: 'Aurevia Live',
    tagline: 'Control Center y pantalla gigante sincronizada',
    icon: MonitorPlay,
    eventFit: 'Salones con pantallas LED, televisores o proyectores',
    tier: 'Incluido en Signature',
    points: [
      'Consola PREVIEW / PROGRAM para el director audiovisual del evento.',
      'Proyección 1080p/4K de fotos aprobadas, dedicatorias, ranking y Hora Loca.',
      'Vinculación segura por código temporal y panel auxiliar para el DJ.',
    ],
  },
];

const FAQS = [
  {
    q: '¿Los invitados deben descargar alguna aplicación o crear cuentas?',
    a: 'No. Todas las experiencias de AUREVIA funcionan directamente desde el navegador del celular (iPhone y Android) mediante enlaces privados o códigos QR.',
  },
  {
    q: '¿Cómo se protegen las fotografías y los datos de los asistentes?',
    a: 'Las imágenes se almacenan en contenedores privados mediante URLs firmadas temporales y pasan por moderación del anfitrión antes de exhibirse en la galería o pantalla gigante.',
  },
  {
    q: '¿Cómo realizo el pago en Colombia?',
    a: 'Una vez generas tu cotización, coordinamos la reserva por WhatsApp con anticipo mediante transferencia bancaria, Nequi o Daviplata y activamos tu evento.',
  },
  {
    q: '¿Qué necesito en el salón para usar Aurevia Live?',
    a: 'Únicamente un computador o tableta conectado a la pantalla o proyector del salón y conexión estable a internet.',
  },
];

export function HomePage() {
  usePageSeo({
    title: 'AUREVIA — Cada momento. Una experiencia.',
    description:
      'Invitaciones digitales en Colombia, RSVP inteligente, álbum colaborativo de fotografías, juegos interactivos y pantalla gigante sincronizada para bodas, XV años y eventos.',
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
  const addonsSum = addons
    .filter((a) => selectedAddons.includes(a.id))
    .reduce((acc, a) => acc + a.price_cop, 0);
  const estimatedTotal = (activePkg?.price_cop ?? 0) + addonsSum;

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
    doc.text(`Inversión Total Verificada: ${formatCop(quoteResult.totalCop)}`, 20, 102);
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
    : `Hola AUREVIA, me interesa conocer más sobre los paquetes de invitaciones y experiencias para mi celebración.`;
  const whatsappUrl = `https://wa.me/573000000000?text=${encodeURIComponent(whatsappText)}`;

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#202320]">
      {/* Navegación Editorial */}
      <header className="sticky top-0 z-40 border-b border-[#EDE5D8] bg-[#FAF8F3]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/" aria-label="AUREVIA Inicio">
            <AureviaLogo variant="dark" size="md" />
          </Link>

          <nav className="hidden items-center gap-7 text-xs font-semibold uppercase tracking-[0.16em] text-[#585E58] md:flex">
            <a href="#ecosistema" className="hover:text-[#193B32]">
              Ecosistema
            </a>
            <a href="#paquetes" className="hover:text-[#193B32]">
              Paquetes
            </a>
            <a href="#cotizador" className="hover:text-[#193B32]">
              Cotizador
            </a>
            <Link to="/demo" className="hover:text-[#193B32]">
              Showroom
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/demo"
              className="hidden rounded-full border border-[#193B32]/25 px-4 py-2 text-xs font-semibold text-[#193B32] hover:bg-[#EDE5D8]/60 sm:inline-block"
            >
              Ver Demos
            </Link>
            <Link
              to="/admin/login"
              className="rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F3] hover:bg-[#235044]"
            >
              Acceso Clientes
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Editorial */}
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-14 sm:pb-24 sm:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#EDE5D8] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#193B32]">
              <Sparkles className="h-3.5 w-3.5 text-[#826735]" />
              Quiet Luxury · Event Technology
            </p>
            <h1 className="font-serif text-5xl font-semibold leading-[1.06] text-[#193B32] sm:text-6xl lg:text-7xl">
              Cada momento.
              <span className="block italic text-[#826735]">Una experiencia.</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#585E58]">
              Más que una invitación digital: un ecosistema completo para bodas, XV años y celebraciones memorables en Colombia. Invitaciones editoriales, RSVP inteligente, álbum colaborativo, juegos en vivo y pantalla gigante sincronizada.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#cotizador"
                className="inline-flex items-center gap-2 rounded-full bg-[#193B32] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#FAF8F3] transition hover:bg-[#235044]"
              >
                Cotizar mi Evento
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                to="/demo"
                className="inline-flex items-center gap-2 rounded-full border border-[#193B32]/30 bg-white px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#193B32] transition hover:bg-[#EDE5D8]/50"
              >
                Explorar Showroom
              </Link>
            </div>
          </div>

          {/* Composición Editorial */}
          <div className="lg:col-span-5">
            <div className="rounded-[2rem] border border-[#EDE5D8] bg-[#193B32] p-8 text-[#FAF8F3] shadow-luxury">
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B99A61]">
                Tres Colecciones · Cinco Módulos
              </p>
              <h2 className="mt-3 font-serif text-3xl font-semibold leading-snug">
                Del primer envío hasta el último recuerdo de la noche.
              </h2>
              <div className="mt-6 space-y-3 border-t border-white/15 pt-5 text-xs text-[#EDE5D8]">
                <div className="flex items-center justify-between">
                  <span>Bodas</span>
                  <span className="font-serif text-sm italic text-[#B99A61]">Luxury Classic</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Mis XV Años</span>
                  <span className="font-serif text-sm italic text-[#B99A61]">Royal Emerald</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Cumpleaños &amp; Galas VIP</span>
                  <span className="font-serif text-sm italic text-[#B99A61]">Golden Night</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categorías y Ecosistema de 5 Productos */}
      <section id="ecosistema" className="border-y border-[#EDE5D8] bg-[#FDFCF9] py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#826735]">
              Ecosistema Modular
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-[#193B32] sm:text-5xl">
              Cinco experiencias diseñadas para convivir en armonía
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PRODUCTS.map((prod) => {
              const Icon = prod.icon;
              return (
                <article
                  key={prod.name}
                  className="flex flex-col justify-between rounded-3xl border border-[#EDE5D8] bg-[#FAF8F3] p-7 transition hover:border-[#B99A61]/60"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <Icon className="h-6 w-6 text-[#193B32]" strokeWidth={1.6} />
                      <span className="rounded-full bg-[#EDE5D8] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#193B32]">
                        {prod.tier}
                      </span>
                    </div>
                    <h3 className="mt-5 font-serif text-2xl font-semibold text-[#193B32]">
                      {prod.name}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-[#826735]">{prod.tagline}</p>
                    <ul className="mt-4 space-y-2 text-xs leading-relaxed text-[#585E58]">
                      {prod.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#193B32]" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 border-t border-[#EDE5D8] pt-4 text-[11px] text-[#585E58]">
                    Ideal para: <strong className="text-[#202320]">{prod.eventFit}</strong>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Paquetes Comerciales (Desde Base de Datos) */}
      <section id="paquetes" className="mx-auto max-w-6xl px-5 py-20">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#826735]">
            Planes Transparentes en Colombia
          </p>
          <h2 className="mt-2 font-serif text-4xl font-semibold text-[#193B32] sm:text-5xl">
            Elige el alcance ideal para tu celebración
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {packages.map((pkg) => {
            const isHighlighted = pkg.code === 'experience';
            return (
              <div
                key={pkg.id}
                className={`flex flex-col justify-between rounded-3xl border p-6 transition ${
                  isHighlighted
                    ? 'border-[#193B32] bg-[#193B32] text-[#FAF8F3] shadow-luxury'
                    : 'border-[#EDE5D8] bg-white text-[#202320]'
                }`}
              >
                <div>
                  <p
                    className={`text-[11px] font-semibold uppercase tracking-[0.2em] ${
                      isHighlighted ? 'text-[#B99A61]' : 'text-[#826735]'
                    }`}
                  >
                    {pkg.name}
                  </p>
                  <p className="mt-3 font-serif text-4xl font-semibold">
                    {formatCop(pkg.price_cop)}
                  </p>
                  <p
                    className={`mt-2 text-xs leading-relaxed ${
                      isHighlighted ? 'text-[#EDE5D8]' : 'text-[#585E58]'
                    }`}
                  >
                    {pkg.tagline}
                  </p>

                  <ul className="mt-5 space-y-2.5 text-xs">
                    {(pkg.features ?? []).map((feat) => (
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

                <a
                  href="#cotizador"
                  onClick={() => setSelectedPkgId(pkg.id)}
                  className={`mt-7 block rounded-full py-2.5 text-center text-xs font-semibold uppercase tracking-wider transition ${
                    isHighlighted
                      ? 'bg-[#B99A61] text-[#193B32] hover:bg-[#FAF8F3]'
                      : 'bg-[#EDE5D8] text-[#193B32] hover:bg-[#193B32] hover:text-[#FAF8F3]'
                  }`}
                >
                  Cotizar {pkg.name}
                </a>
              </div>
            );
          })}
        </div>
      </section>

      {/* Cotizador Interactivo con Validación en Servidor y PDF */}
      <section id="cotizador" className="border-y border-[#EDE5D8] bg-[#EDE5D8]/45 py-20">
        <div className="mx-auto max-w-4xl px-5">
          <div className="rounded-[2rem] border border-[#EDE5D8] bg-[#FDFCF9] p-7 shadow-luxury sm:p-10">
            <div className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#826735]">
                Cotizador Oficial
              </p>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-[#193B32] sm:text-4xl">
                Calcula tu propuesta personalizada
              </h2>
            </div>

            <form onSubmit={handleQuoteSubmit} className="mt-8 grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#202320]">
                  Tipo de evento
                </label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full rounded-xl border border-[#EDE5D8] bg-white px-3.5 py-2.5 text-sm"
                >
                  <option value="wedding">Boda</option>
                  <option value="quinceanera">Mis XV Años</option>
                  <option value="birthday_vip">Cumpleaños / Aniversario VIP</option>
                  <option value="corporate">Evento Corporativo</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#202320]">
                  Paquete base
                </label>
                <select
                  value={selectedPkgId}
                  onChange={(e) => setSelectedPkgId(e.target.value)}
                  className="w-full rounded-xl border border-[#EDE5D8] bg-white px-3.5 py-2.5 text-sm"
                >
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatCop(p.price_cop)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#202320]">
                  Fecha estimada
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
                  Cantidad aproximada de invitados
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
                  WhatsApp de contacto *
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
                    Servicios adicionales opcionales:
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {addons.map((a) => {
                      const active = selectedAddons.includes(a.id);
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => toggleAddon(a.id)}
                          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                            active
                              ? 'border-[#193B32] bg-[#193B32]/5 font-semibold text-[#193B32]'
                              : 'border-[#EDE5D8] bg-white text-[#585E58]'
                          }`}
                        >
                          <span>{a.name}</span>
                          <span className="font-mono font-bold">+{formatCop(a.price_cop)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EDE5D8] pt-5 sm:col-span-2">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#585E58]">
                    Valor Estimado
                  </p>
                  <p className="font-serif text-3xl font-semibold text-[#193B32]">
                    {formatCop(estimatedTotal)}
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submittingQuote}
                  className="rounded-full bg-[#193B32] px-7 py-3 text-xs font-semibold uppercase tracking-wider text-[#FAF8F3] hover:bg-[#235044] disabled:opacity-60"
                >
                  {submittingQuote ? 'Validando precios...' : 'Generar Cotización Oficial'}
                </button>
              </div>
            </form>

            {quoteError && (
              <p className="mt-4 text-xs font-semibold text-rose-700">{quoteError}</p>
            )}

            {quoteResult && (
              <div className="mt-6 rounded-2xl border border-[#193B32]/25 bg-[#EDE5D8]/50 p-5">
                <p className="text-xs font-semibold text-[#193B32]">
                  Cotización registrada: <strong>{quoteResult.quoteCode}</strong> · Total verificado:{' '}
                  <strong>{formatCop(quoteResult.totalCop)}</strong>
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={downloadQuotePdf}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#193B32] px-4 py-2 text-xs font-semibold text-[#FAF8F3]"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Descargar Propuesta PDF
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
        </div>
      </section>

      {/* Proceso de contratación y FAQ */}
      <section className="mx-auto max-w-5xl px-5 py-20">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#826735]">
              Proceso Simple
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#193B32]">
              Cómo contratamos y preparamos tu evento
            </h2>
            <ol className="mt-6 space-y-4 text-sm text-[#585E58]">
              <li><strong className="text-[#193B32]">1. Cotiza y elige tu paquete:</strong> define fecha, cantidad de invitados y módulos.</li>
              <li><strong className="text-[#193B32]">2. Reserva con anticipo manual:</strong> transferencia, Nequi o Daviplata confirmado por WhatsApp.</li>
              <li><strong className="text-[#193B32]">3. Personalización editorial:</strong> cargamos fotografías, cronograma y lista de invitados.</li>
              <li><strong className="text-[#193B32]">4. Disfruta en vivo:</strong> invitados conectados y recuerdos resguardados en tu álbum privado.</li>
            </ol>
          </div>

          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#826735]">
              Preguntas Frecuentes
            </p>
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group rounded-2xl border border-[#EDE5D8] bg-white p-4 text-xs"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-[#193B32]">
                  {item.q}
                  <ChevronDown className="h-4 w-4 text-[#826735]" />
                </summary>
                <p className="mt-2 leading-relaxed text-[#585E58]">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Footer Editorial */}
      <footer className="border-t border-[#EDE5D8] bg-[#193B32] px-5 py-10 text-[#FAF8F3]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <AureviaLogo variant="light" size="sm" />
          <div className="flex flex-wrap gap-5 text-xs text-[#EDE5D8]">
            <Link to="/demo" className="hover:text-white">
              Showroom
            </Link>
            <Link to="/privacidad" className="hover:text-white">
              Privacidad y Datos
            </Link>
            <Link to="/terminos" className="hover:text-white">
              Términos del Servicio
            </Link>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="hover:text-white">
              WhatsApp
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
