import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookHeart,
  Camera,
  Check,
  Heart,
  Home,
  Images,
  Plus,
  Send,
  Sparkles,
  X,
} from 'lucide-react';

type SocialDemoTab = 'inicio' | 'galeria' | 'camara' | 'mensajes';

interface DemoPost {
  id: string;
  author: string;
  time: string;
  message: string;
  imageUrl: string;
  frameLabel?: string;
  reactions: number;
  liked: boolean;
}

interface DemoStory {
  id: string;
  label: string;
  author: string;
  imageUrl: string;
  caption: string;
}

interface DemoDedication {
  id: string;
  author: string;
  message: string;
  time: string;
}

const DEMO_STORIES: readonly DemoStory[] = [
  {
    id: 'brindis',
    label: 'El brindis',
    author: 'Camila R.',
    imageUrl: '/images/editorial/demo-wedding-cover.jpg',
    caption: '¡Por una vida llena de momentos así!',
  },
  {
    id: 'fiesta',
    label: 'La fiesta',
    author: 'Mateo V.',
    imageUrl: '/images/steps/step-4-disfruta.jpg',
    caption: 'La pista encendida desde el primer minuto.',
  },
  {
    id: 'invitados',
    label: 'Nuestros invitados',
    author: 'Lucía M.',
    imageUrl: '/images/steps/step-5-conserva.jpg',
    caption: 'Reencontrarnos aquí lo hace inolvidable.',
  },
];

const INITIAL_POSTS: DemoPost[] = [
  {
    id: 'post-1',
    author: 'Camila R.',
    time: 'Hace 4 min',
    message: 'El primer brindis de la noche. ¡Qué emoción acompañarlos!',
    imageUrl: '/images/steps/step-4-disfruta.jpg',
    reactions: 14,
    liked: false,
  },
  {
    id: 'post-2',
    author: 'Mateo V.',
    time: 'Hace 12 min',
    message: 'Desde nuestra mesa celebrando cada detalle.',
    imageUrl: '/images/steps/step-3-comparte.jpg',
    reactions: 9,
    liked: true,
  },
  {
    id: 'post-3',
    author: 'Lucía M.',
    time: 'Hace 25 min',
    message: 'Un recuerdo espontáneo antes de abrir la pista.',
    imageUrl: '/images/steps/step-5-conserva.jpg',
    reactions: 18,
    liked: false,
  },
];

const INITIAL_DEDICATIONS: DemoDedication[] = [
  {
    id: 'ded-1',
    author: 'Familia Mendoza',
    message: 'Que esta nueva etapa esté siempre rodeada de amor, risas y noches tan especiales como hoy.',
    time: 'Hace 8 min',
  },
  {
    id: 'ded-2',
    author: 'Sofía & Andrés',
    message: 'Gracias por hacernos parte de su historia. ¡Salud por ustedes!',
    time: 'Hace 19 min',
  },
];

const CAMERA_SAMPLES = [
  { id: 'c1', label: 'Brindis', url: '/images/editorial/demo-wedding-cover.jpg' },
  { id: 'c2', label: 'Celebración', url: '/images/steps/step-4-disfruta.jpg' },
  { id: 'c3', label: 'Mesa', url: '/images/steps/step-3-comparte.jpg' },
] as const;

const CAMERA_FRAMES = [
  { id: 'signature', label: 'Signature Luxury', border: '#BC9860' },
  { id: 'editorial', label: 'Editorial Cover', border: '#E5D8C8' },
  { id: 'golden', label: 'Golden Night', border: '#D4AF37' },
] as const;

const SOCIAL_HIGHLIGHTS = [
  'Solo para tus invitados.',
  'Sin descargar aplicaciones.',
  'Recuerdos compartidos en vivo.',
  'Personalizada con la identidad de tu celebración.',
] as const;

export function HomeSocialDemo() {
  const [tab, setTab] = useState<SocialDemoTab>('inicio');
  const [posts, setPosts] = useState<DemoPost[]>(INITIAL_POSTS);
  const [dedications, setDedications] = useState<DemoDedication[]>(INITIAL_DEDICATIONS);
  const [activeStory, setActiveStory] = useState<DemoStory | null>(null);

  // Cámara simulada (sin permisos reales)
  const [sampleIdx, setSampleIdx] = useState(0);
  const [frameIdx, setFrameIdx] = useState(0);
  const [photoCaption, setPhotoCaption] = useState('');

  // Dedicatoria simulada
  const [dedAuthor, setDedAuthor] = useState('');
  const [dedText, setDedText] = useState('');

  const toggleReaction = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, liked: !p.liked, reactions: p.liked ? p.reactions - 1 : p.reactions + 1 }
          : p,
      ),
    );
  };

  const handlePublishSimulatedPhoto = (e: FormEvent) => {
    e.preventDefault();
    const sample = CAMERA_SAMPLES[sampleIdx];
    const frame = CAMERA_FRAMES[frameIdx];
    const newPost: DemoPost = {
      id: `post-${Date.now()}`,
      author: 'Tú (Invitado)',
      time: 'Justo ahora',
      message: photoCaption.trim() || 'Compartido desde la celebración.',
      imageUrl: sample.url,
      frameLabel: frame.label,
      reactions: 1,
      liked: true,
    };
    setPosts((prev) => [newPost, ...prev]);
    setPhotoCaption('');
    setTab('inicio');
  };

  const handleAddDedication = (e: FormEvent) => {
    e.preventDefault();
    const message = dedText.trim();
    if (!message) return;
    setDedications((prev) => [
      {
        id: `ded-${Date.now()}`,
        author: dedAuthor.trim() || 'Invitado especial',
        message,
        time: 'Justo ahora',
      },
      ...prev,
    ]);
    setDedAuthor('');
    setDedText('');
  };

  const photosCount = 12 + (posts.length - INITIAL_POSTS.length);
  const guestsCount = 48;
  const dedicationsCount = 10 + (dedications.length - INITIAL_DEDICATIONS.length);

  return (
    <div className="grid items-start gap-7 lg:grid-cols-12 lg:gap-9">
      {/* Columna comercial editorial (escritorio izquierda / móvil arriba compacto) */}
      <div className="space-y-5 lg:col-span-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#8A6D3B]">
            Aurevia Social · Ejemplo interactivo
          </p>
          <h3 className="mt-2 font-serif text-3xl font-semibold leading-tight text-[#292624] sm:text-4xl">
            Tu celebración.{' '}
            <span className="italic text-[#997843]">Tu propia red social.</span>
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-[#292624]/80">
            Todas las fotografías, historias y mensajes de tus invitados en un espacio privado,
            creado exclusivamente para tu gran día.
          </p>
        </div>

        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
          {SOCIAL_HIGHLIGHTS.map((item) => (
            <li key={item} className="flex items-center gap-2.5 text-xs font-medium text-[#292624]">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#294139]/10 text-[#294139]">
                <Check className="h-3 w-3" aria-hidden="true" />
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="pt-1">
          <Link
            to="/social/valeria-alejandro"
            className="home-metallic-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full border border-[#BC9860]/60 bg-[#292624] px-7 py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#FAF7F2] shadow-lg transition hover:-translate-y-0.5 sm:w-auto"
          >
            <span>ENTRAR A LA CELEBRACIÓN</span>
            <ArrowRight className="h-4 w-4 text-[#E5D8C8]" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Experiencia Social simulada (sin marco artificial de teléfono) */}
      <div className="relative overflow-hidden rounded-[1.75rem] border border-[#BC9860]/45 bg-[#FAF7F2] shadow-lg lg:col-span-7">
        {/* Contenido scrolleable compacto */}
        <div className="max-h-[500px] space-y-4 overflow-y-auto p-4 pb-20 sm:p-5 sm:pb-20">
          {/* ── TAB INICIO: PORTADA + HISTORIAS + MURO ───────────────────── */}
          {tab === 'inicio' && (
            <>
              {/* Portada de la red social */}
              <div className="relative overflow-hidden rounded-2xl border border-[#BC9860]/40">
                <div className="relative h-44 sm:h-48">
                  <img
                    src="/images/editorial/hero-celebration.jpg"
                    alt="Celebración en vivo"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#292624]/92 via-[#292624]/45 to-black/15" />

                  <div className="absolute inset-x-3 top-3 flex items-center justify-between text-[10px]">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#292624]/75 px-2.5 py-1 font-semibold uppercase tracking-[0.16em] text-[#E5D8C8] backdrop-blur-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                      En celebración · Demo
                    </span>
                    <span className="rounded-full border border-white/30 bg-black/30 px-2.5 py-0.5 font-serif text-xs font-semibold tracking-widest text-white backdrop-blur-sm">
                      V · A
                    </span>
                  </div>

                  <div className="absolute inset-x-4 bottom-3.5 text-[#FAF7F2]">
                    <p className="font-serif text-2xl font-semibold leading-tight">
                      Valeria & Alejandro
                    </p>
                    <p className="text-[11px] italic text-[#E5D8C8]">
                      Nuestra noche, desde tus ojos.
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3 text-[10px] font-medium text-white/85">
                      <span><strong className="text-[#E5D8C8]">{photosCount}</strong> fotos</span>
                      <span>·</span>
                      <span><strong className="text-[#E5D8C8]">{guestsCount}</strong> invitados</span>
                      <span>·</span>
                      <span><strong className="text-[#E5D8C8]">{dedicationsCount}</strong> dedicatorias</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Carrusel horizontal de historias */}
              <div className="play-no-scrollbar flex items-start gap-3 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setTab('camara')}
                  className="flex w-16 shrink-0 flex-col items-center gap-1 text-center"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-[#BC9860] bg-white text-[#8A6D3B] transition hover:scale-105">
                    <Plus className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="w-full truncate text-[10px] font-semibold text-[#292624]">
                    Tu historia
                  </span>
                </button>

                {DEMO_STORIES.map((story) => (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => setActiveStory(story)}
                    className="flex w-16 shrink-0 flex-col items-center gap-1 text-center"
                  >
                    <span className="h-14 w-14 rounded-full bg-gradient-to-tr from-[#BC9860] to-[#E5D8C8] p-[2px] transition hover:scale-105">
                      <img
                        src={story.imageUrl}
                        alt={story.label}
                        className="h-full w-full rounded-full border-2 border-[#FAF7F2] object-cover"
                      />
                    </span>
                    <span className="w-full truncate text-[10px] font-medium text-[#292624]">
                      {story.label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Muro Social */}
              <div className="space-y-3">
                {posts.map((post) => (
                  <article
                    key={post.id}
                    className="home-hero-chapter-enter overflow-hidden rounded-2xl border border-[#E5D8C8] bg-white shadow-sm"
                  >
                    <div className="flex items-center justify-between px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E5D8C8]/70 font-serif text-xs font-semibold text-[#292624]">
                          {post.author[0]}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-[#292624]">{post.author}</p>
                          <p className="text-[10px] text-[#292624]/55">{post.time}</p>
                        </div>
                      </div>
                      {post.frameLabel && (
                        <span className="rounded-full bg-[#FAF7F2] px-2 py-0.5 text-[9px] font-semibold text-[#8A6D3B]">
                          {post.frameLabel}
                        </span>
                      )}
                    </div>

                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#292624]">
                      <img
                        src={post.imageUrl}
                        alt={post.message}
                        className="h-full w-full object-cover"
                      />
                      {post.frameLabel && (
                        <div className="pointer-events-none absolute inset-2 rounded-lg border border-[#BC9860]/80" />
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                      <p className="text-xs leading-snug text-[#292624]/85">{post.message}</p>
                      <button
                        type="button"
                        onClick={() => toggleReaction(post.id)}
                        aria-label="Reaccionar con corazón"
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
                          post.liked
                            ? 'border-rose-300 bg-rose-50 text-rose-600'
                            : 'border-[#E5D8C8] bg-[#FAF7F2] text-[#292624]/75'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${post.liked ? 'fill-rose-500 text-rose-500' : ''}`} />
                        <span>{post.reactions}</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {/* ── TAB GALERÍA: MOSAICO FOTOGRÁFICO EDITORIAL ───────────────── */}
          {tab === 'galeria' && (
            <div className="home-hero-chapter-enter space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8A6D3B]">
                    Galería Privada
                  </p>
                  <h4 className="font-serif text-xl font-semibold text-[#292624]">
                    Recuerdos de la noche ({photosCount})
                  </h4>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {posts.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`group relative overflow-hidden rounded-xl border border-[#E5D8C8] ${
                      idx === 0 ? 'col-span-2 aspect-[16/10] sm:col-span-2 sm:row-span-2 sm:aspect-auto' : 'aspect-square'
                    }`}
                  >
                    <img
                      src={p.imageUrl}
                      alt={p.author}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-medium text-white backdrop-blur-sm">
                      {p.author}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAB CÁMARA: FOTOS FICTICIAS + MARCOS + COMPARTIR AL MURO ─── */}
          {tab === 'camara' && (
            <form onSubmit={handlePublishSimulatedPhoto} className="home-hero-chapter-enter space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8A6D3B]">
                    Cámara con Marcos · Simulación
                  </p>
                  <h4 className="font-serif text-xl font-semibold text-[#292624]">
                    Comparte un momento en el muro
                  </h4>
                </div>
              </div>

              <div
                className="relative mx-auto aspect-[4/3] max-w-xs overflow-hidden rounded-2xl border-2 p-1.5 shadow-md"
                style={{ borderColor: CAMERA_FRAMES[frameIdx].border, backgroundColor: '#FAF7F2' }}
              >
                <img
                  src={CAMERA_SAMPLES[sampleIdx].url}
                  alt={CAMERA_SAMPLES[sampleIdx].label}
                  className="h-full w-full rounded-xl object-cover"
                />
                <div
                  className="pointer-events-none absolute inset-3 rounded-lg border"
                  style={{ borderColor: `${CAMERA_FRAMES[frameIdx].border}99` }}
                />
                <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/65 px-3 py-0.5 text-[9px] font-semibold uppercase tracking-widest text-[#FAF7F2]">
                  {CAMERA_FRAMES[frameIdx].label}
                </span>
              </div>

              <div className="flex flex-wrap justify-center gap-1.5">
                {CAMERA_SAMPLES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSampleIdx(idx)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
                      sampleIdx === idx
                        ? 'border-[#BC9860] bg-[#292624] text-[#FAF7F2]'
                        : 'border-[#E5D8C8] bg-white text-[#292624]'
                    }`}
                  >
                    Foto: {s.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap justify-center gap-1.5">
                {CAMERA_FRAMES.map((fr, idx) => (
                  <button
                    key={fr.id}
                    type="button"
                    onClick={() => setFrameIdx(idx)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
                      frameIdx === idx
                        ? 'border-[#BC9860] bg-[#E5D8C8] text-[#292624]'
                        : 'border-[#E5D8C8] bg-white text-[#292624]/75'
                    }`}
                  >
                    {fr.label}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={photoCaption}
                onChange={(e) => setPhotoCaption(e.target.value)}
                placeholder="Agrega un comentario breve (opcional)…"
                maxLength={80}
                className="w-full rounded-xl border border-[#E5D8C8] bg-white px-3.5 py-2 text-xs text-[#292624] focus:border-[#BC9860] focus:outline-none"
              />

              <button
                type="submit"
                className="home-metallic-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#292624] text-xs font-bold uppercase tracking-[0.16em] text-[#FAF7F2]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#BC9860]" aria-hidden="true" />
                Publicar en el muro
              </button>
            </form>
          )}

          {/* ── TAB MENSAJES: DEDICATORIAS EMOTIVAS ──────────────────────── */}
          {tab === 'mensajes' && (
            <div className="home-hero-chapter-enter space-y-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8A6D3B]">
                  Libro de Dedicatorias
                </p>
                <h4 className="font-serif text-xl font-semibold text-[#292624]">
                  Palabras que permanecen ({dedicationsCount})
                </h4>
              </div>

              <form onSubmit={handleAddDedication} className="space-y-2.5 rounded-2xl border border-[#E5D8C8] bg-white p-3.5">
                <input
                  type="text"
                  value={dedAuthor}
                  onChange={(e) => setDedAuthor(e.target.value)}
                  placeholder="Tu nombre (ej. Carolina)"
                  maxLength={40}
                  className="w-full rounded-xl border border-[#E5D8C8] px-3 py-2 text-xs focus:border-[#BC9860] focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={dedText}
                  onChange={(e) => setDedText(e.target.value)}
                  placeholder="Escribe una dedicatoria de ejemplo para los homenajeados…"
                  maxLength={180}
                  required
                  className="w-full rounded-xl border border-[#E5D8C8] px-3 py-2 text-xs focus:border-[#BC9860] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#292624] text-[11px] font-bold uppercase tracking-[0.16em] text-[#FAF7F2]"
                >
                  <Send className="h-3.5 w-3.5 text-[#BC9860]" aria-hidden="true" />
                  Dejar dedicatoria
                </button>
              </form>

              <div className="space-y-2.5">
                {dedications.map((ded) => (
                  <article key={ded.id} className="rounded-2xl border border-[#E5D8C8] bg-white p-4">
                    <p className="font-serif text-base italic leading-snug text-[#292624]">
                      «{ded.message}»
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-[#292624]/65">
                      <span className="font-semibold text-[#292624]">{ded.author}</span>
                      <span>{ded.time}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Visor modal de historias dentro del módulo Social */}
        {activeStory && (
          <div className="home-hero-chapter-enter absolute inset-0 z-20 flex flex-col justify-between bg-[#292624] p-4 text-[#FAF7F2]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#BC9860]">
                  {activeStory.label}
                </p>
                <p className="text-xs font-semibold">{activeStory.author}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveStory(null)}
                aria-label="Cerrar historia"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="my-2 flex-1 overflow-hidden rounded-2xl">
              <img
                src={activeStory.imageUrl}
                alt={activeStory.label}
                className="h-full w-full object-cover"
              />
            </div>
            <p className="text-center font-serif text-base italic text-[#E5D8C8]">
              «{activeStory.caption}»
            </p>
          </div>
        )}

        {/* Barra inferior compacta: Inicio | Galería | Cámara | Mensajes */}
        <nav
          aria-label="Navegación de demostración Aurevia Social"
          className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-around rounded-full border border-[#E5D8C5] bg-[#FFFDFA]/95 px-2 py-1.5 text-[#342D27] shadow-xl backdrop-blur-md"
        >
          {(
            [
              { id: 'inicio', label: 'Inicio', Icon: Home },
              { id: 'galeria', label: 'Galería', Icon: Images },
              { id: 'camara', label: 'Cámara', Icon: Camera },
              { id: 'mensajes', label: 'Mensajes', Icon: BookHeart },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[10px] font-semibold transition ${
                  active ? 'bg-[#EDE2D2] text-[#342D27]' : 'text-[#68574A] hover:bg-[#FAF7F2]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
