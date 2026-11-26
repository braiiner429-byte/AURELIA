import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Crown,
  Smartphone,
  Tablet,
  Monitor,
  Sparkles,
  Camera,
  BookOpen,
  Image as ImageIcon,
  CheckCircle2,
  Lock,
  Layers,
  ExternalLink,
  Download,
  Wifi,
  Globe,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export function DemoHubPage() {
  const [activeTab, setActiveTab] = useState<'invitations' | 'memories' | 'admin' | 'matrix'>('invitations');

  const netlifyBase = 'https://aurevia-demo-8cr5.netlify.app';
  const localBase = 'http://192.168.80.28:5173';

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F2421]">
      {/* Header */}
      <header className="border-b border-[#C5A059]/30 bg-[#14261F] text-[#FAF7F2] sticky top-0 z-40 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:py-4">
          <div className="flex items-center gap-2.5">
            <Crown className="h-5 w-5 text-[#C5A059]" />
            <span className="font-display text-lg font-bold tracking-[0.2em] text-[#FAF7F2]">AUREVIA</span>
            <span className="hidden sm:inline-block rounded-full bg-[#C5A059]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C5A059]">
              Centro de Pruebas
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/">
              <Button variant="ghost" size="sm" className="text-xs text-[#FAF7F2]/80 hover:text-white">
                Inicio
              </Button>
            </Link>
            <Link to="/admin/login">
              <Button variant="champagne" size="sm" className="text-xs font-bold">
                <Lock className="mr-1.5 h-3.5 w-3.5" />
                Acceso Admin
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-b from-[#14261F] to-[#1F3A30] text-[#FAF7F2] px-4 py-10 sm:py-16 text-center">
        <div className="mx-auto max-w-4xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A059]/60 bg-[#C5A059]/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#C5A059]">
            <Sparkles className="h-3.5 w-3.5" />
            Cierre de Jornada · Fases 1 a 4 Verificadas
          </span>
          <h1 className="mt-4 font-serif text-3xl font-bold leading-tight sm:text-5xl text-[#FAF7F2]">
            Centro de Demostración &amp; Pruebas Multidispositivo
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-xs sm:text-sm leading-relaxed text-[#FAF7F2]/80">
            Plataforma digital para bodas, XV años y aniversarios VIP. Accede desde tu computador, iPad o smartphone para evaluar las tres plantillas comerciales, el sistema RSVP y el nuevo módulo colaborativo <strong>AUREVIA Memories</strong>.
          </p>

          {/* Quick links banner */}
          <div className="mt-8 grid gap-3 sm:grid-cols-2 max-w-xl mx-auto text-left text-xs">
            <div className="rounded-xl border border-[#C5A059]/40 bg-black/25 p-3.5 backdrop-blur-sm">
              <div className="flex items-center gap-2 font-bold text-[#C5A059]">
                <Globe className="h-4 w-4" />
                <span>Enlace Netlify (HTTPS Público):</span>
              </div>
              <a
                href={`${netlifyBase}/demo`}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block truncate text-xs text-[#FAF7F2] underline hover:text-[#C5A059]"
              >
                {netlifyBase}/demo
              </a>
            </div>

            <div className="rounded-xl border border-[#C5A059]/40 bg-black/25 p-3.5 backdrop-blur-sm">
              <div className="flex items-center gap-2 font-bold text-[#C5A059]">
                <Wifi className="h-4 w-4" />
                <span>Enlace Red Local (Para iPad / iPhone):</span>
              </div>
              <a
                href={`${localBase}/demo`}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block truncate text-xs text-[#FAF7F2] underline hover:text-[#C5A059]"
              >
                {localBase}/demo
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <div className="sticky top-14 z-30 border-b border-[#C5A059]/20 bg-[#FAF7F2]/90 backdrop-blur-md px-4 py-2">
        <div className="mx-auto flex max-w-5xl justify-center gap-2 overflow-x-auto py-1">
          <button
            type="button"
            onClick={() => setActiveTab('invitations')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'invitations'
                ? 'bg-[#14261F] text-[#FAF7F2] shadow-sm'
                : 'text-[#1F2421]/70 hover:bg-[#C5A059]/10'
            }`}
          >
            1. Plantillas de Invitación (3)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('memories')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'memories'
                ? 'bg-[#14261F] text-[#FAF7F2] shadow-sm'
                : 'text-[#1F2421]/70 hover:bg-[#C5A059]/10'
            }`}
          >
            2. AUREVIA Memories
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('matrix')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'matrix'
                ? 'bg-[#14261F] text-[#FAF7F2] shadow-sm'
                : 'text-[#1F2421]/70 hover:bg-[#C5A059]/10'
            }`}
          >
            3. Matriz de Pruebas &amp; Dispositivos
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'admin'
                ? 'bg-[#14261F] text-[#FAF7F2] shadow-sm'
                : 'text-[#1F2421]/70 hover:bg-[#C5A059]/10'
            }`}
          >
            4. Panel de Administración
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
        {/* Tab 1: 3 Commercial Invitations */}
        {activeTab === 'invitations' && (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="font-serif text-2xl font-bold text-[#14261F] sm:text-3xl">
                Tres Plantillas Comerciales Configurables
              </h2>
              <p className="mt-1 text-xs text-[#5C6660]">
                Diseños editoriales premium adaptables a cualquier evento sin modificar código.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {/* Card 1: Wedding (Luxury Classic) */}
              <Card className="flex flex-col justify-between border-[#C5A059]/30 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#FAF7F2] border border-[#C5A059]/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#14261F]">
                      Boda · Luxury Classic
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      En Base de Datos
                    </span>
                  </div>

                  <h3 className="mt-3 font-serif text-xl font-bold text-[#14261F]">
                    Sofía &amp; Sebastián
                  </h3>
                  <p className="mt-1 text-xs text-[#5C6660]">
                    Paleta Marfil, Oro Champaña y Serif Clásica. Incluye cuenta regresiva, ubicación con Maps, código de vestimenta y RSVP interactivo.
                  </p>

                  <div className="mt-4 flex justify-center p-3 bg-[#FAF7F2] rounded-lg border border-[#C5A059]/20">
                    <img
                      src="/qr-demo/boda-invitacion.svg"
                      alt="QR Boda"
                      className="h-28 w-28 rounded object-contain"
                    />
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  <Link to="/e/test-boda-valeria-alejandro" className="block">
                    <Button variant="primary" size="sm" className="w-full text-xs font-bold">
                      <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                      Abrir Invitación Real (/e/...)
                    </Button>
                  </Link>
                  <Link to="/demo/preview/luxury_classic" className="block">
                    <Button variant="outline" size="sm" className="w-full text-xs">
                      Ver en Demostrador Interactivo
                    </Button>
                  </Link>
                </div>
              </Card>

              {/* Card 2: Quinceañera (Royal Emerald) */}
              <Card className="flex flex-col justify-between border-[#C5A059]/30 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#14261F]/10 border border-[#14261F]/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#14261F]">
                      XV Años · Royal Emerald
                    </span>
                    <span className="text-[10px] font-bold text-[#C5A059] bg-[#C5A059]/10 px-2 py-0.5 rounded">
                      Fase 2
                    </span>
                  </div>

                  <h3 className="mt-3 font-serif text-xl font-bold text-[#14261F]">
                    Valentina Morales
                  </h3>
                  <p className="mt-1 text-xs text-[#5C6660]">
                    Paleta Verde Esmeralda Real, Oro y ornamentos botánicos finos. Ideal para quinceañeras de gala y eventos nocturnos.
                  </p>

                  <div className="mt-4 flex justify-center p-3 bg-[#FAF7F2] rounded-lg border border-[#C5A059]/20">
                    <img
                      src="/qr-demo/xv-valentina.svg"
                      alt="QR XV Años"
                      className="h-28 w-28 rounded object-contain"
                    />
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  <Link to="/demo/preview/royal_emerald" className="block">
                    <Button variant="primary" size="sm" className="w-full text-xs font-bold">
                      <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                      Abrir Invitación XV Años
                    </Button>
                  </Link>
                </div>
              </Card>

              {/* Card 3: Birthday VIP (Golden Night) */}
              <Card className="flex flex-col justify-between border-[#C5A059]/30 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-black/10 border border-black/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black">
                      Cumpleaños · Golden Night
                    </span>
                    <span className="text-[10px] font-bold text-[#C5A059] bg-[#C5A059]/10 px-2 py-0.5 rounded">
                      Dark Luxury
                    </span>
                  </div>

                  <h3 className="mt-3 font-serif text-xl font-bold text-[#14261F]">
                    Roberto Morales (50 Años)
                  </h3>
                  <p className="mt-1 text-xs text-[#5C6660]">
                    Atmósfera nocturna oscura de alta costura en negro, grafito y dorado metálico. Diseñada para aniversarios y cumpleaños VIP.
                  </p>

                  <div className="mt-4 flex justify-center p-3 bg-[#FAF7F2] rounded-lg border border-[#C5A059]/20">
                    <img
                      src="/qr-demo/cumpleanos-vip.svg"
                      alt="QR Cumpleaños VIP"
                      className="h-28 w-28 rounded object-contain"
                    />
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  <Link to="/demo/preview/golden_night" className="block">
                    <Button variant="primary" size="sm" className="w-full text-xs font-bold">
                      <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                      Abrir Invitación Cumpleaños
                    </Button>
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* Tab 2: Memories Portal */}
        {activeTab === 'memories' && (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="font-serif text-2xl font-bold text-[#14261F] sm:text-3xl">
                AUREVIA Memories · Experiencia de Invitados
              </h2>
              <p className="mt-1 text-xs text-[#5C6660]">
                Módulo móvil colaborativo sin descargas de apps ni registros requeridos.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <Card className="border-[#C5A059]/30 p-5 bg-white">
                <div className="rounded-full bg-[#14261F]/10 p-3 w-fit text-[#14261F]">
                  <Camera className="h-6 w-6" />
                </div>
                <h3 className="mt-3 font-serif text-lg font-bold text-[#14261F]">
                  Carga de Fotografías
                </h3>
                <p className="mt-1 text-xs text-[#5C6660]">
                  Permite a los invitados capturar o seleccionar fotos desde su celular, con optimización previa en el navegador y registro de mesa.
                </p>
                <div className="mt-4">
                  <Link to="/e/test-boda-valeria-alejandro/memories?mesa=1">
                    <Button variant="primary" size="sm" className="w-full text-xs font-bold">
                      Probar Carga (Mesa 1)
                    </Button>
                  </Link>
                </div>
              </Card>

              <Card className="border-[#C5A059]/30 p-5 bg-white">
                <div className="rounded-full bg-[#14261F]/10 p-3 w-fit text-[#14261F]">
                  <ImageIcon className="h-6 w-6" />
                </div>
                <h3 className="mt-3 font-serif text-lg font-bold text-[#14261F]">
                  Galería Colaborativa en Vivo
                </h3>
                <p className="mt-1 text-xs text-[#5C6660]">
                  Muro interactivo con fotos aprobadas por moderación, filtrables por mesa o favoritas, con carrusel a pantalla completa.
                </p>
                <div className="mt-4">
                  <Link to="/e/test-boda-valeria-alejandro/gallery">
                    <Button variant="outline" size="sm" className="w-full text-xs font-bold">
                      Ver Galería en Vivo
                    </Button>
                  </Link>
                </div>
              </Card>

              <Card className="border-[#C5A059]/30 p-5 bg-white">
                <div className="rounded-full bg-[#14261F]/10 p-3 w-fit text-[#14261F]">
                  <BookOpen className="h-6 w-6" />
                </div>
                <h3 className="mt-3 font-serif text-lg font-bold text-[#14261F]">
                  Libro de Firmas Digital
                </h3>
                <p className="mt-1 text-xs text-[#5C6660]">
                  Los invitados pueden dejar sus mejores deseos escribiendo un mensaje o dibujando su firma manuscrita en pantalla táctil.
                </p>
                <div className="mt-4">
                  <Link to="/e/test-boda-valeria-alejandro/messages">
                    <Button variant="outline" size="sm" className="w-full text-xs font-bold">
                      Ver Libro de Firmas
                    </Button>
                  </Link>
                </div>
              </Card>
            </div>

            {/* AUREVIA PLAY (Fase 5) */}
            <Card className="border-[#C5A059]/40 bg-white p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="rounded-full bg-[#14261F] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C5A059]">
                    Fase 5 · AUREVIA PLAY
                  </span>
                  <h3 className="mt-2 font-serif text-xl font-bold text-[#14261F]">
                    Juegos, Competencias &amp; Experiencias en Tiempo Real
                  </h3>
                  <p className="mt-1 text-xs text-[#5C6660]">
                    Trivia Live, Batalla de Mesas, Bingo Fotográfico 3×3, Ruleta VIP, Cabina DJ, Live Buzzer, QR Hunter y Reacciones Live.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Link to="/e/test-boda-valeria-alejandro/play">
                    <Button variant="primary" size="sm" className="text-xs font-bold">
                      Portal PLAY
                    </Button>
                  </Link>
                  <Link to="/e/test-boda-valeria-alejandro/ranking">
                    <Button variant="outline" size="sm" className="text-xs font-bold">
                      Ranking
                    </Button>
                  </Link>
                  <Link to="/e/test-boda-valeria-alejandro/dj">
                    <Button variant="outline" size="sm" className="text-xs font-bold">
                      Cabina DJ
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>

            {/* AUREVIA LIVE (Fase 6) */}
            <Card className="border-[#C5A059]/40 bg-[#14261F] text-[#FAF7F2] p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="rounded-full bg-[#C5A059]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C5A059]">
                    Fase 6 · AUREVIA LIVE
                  </span>
                  <h3 className="mt-2 font-serif text-xl font-bold text-white">
                    Pantalla Gigante Sincronizada &amp; Cabina Auxiliar
                  </h3>
                  <p className="mt-1 text-xs text-white/75">
                    Proyección 1080p/4K en vivo, vinculación segura con código temporal y panel auxiliar de coordinación DJ.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Link to="/screen/test-boda-valeria-alejandro">
                    <Button variant="champagne" size="sm" className="text-xs font-bold">
                      Ver Pantalla Gigante
                    </Button>
                  </Link>
                  <Link to="/screen">
                    <Button variant="outline" size="sm" className="text-xs font-bold">
                      Vincular Pantalla
                    </Button>
                  </Link>
                  <Link to="/e/test-boda-valeria-alejandro/dj-live">
                    <Button variant="outline" size="sm" className="text-xs font-bold">
                      Panel Auxiliar DJ
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>

            {/* QR Card Showcase */}
            <Card className="border-[#C5A059]/40 bg-gradient-to-r from-[#14261F] to-[#1F3A30] text-[#FAF7F2] p-6">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="bg-white p-3 rounded-xl border border-[#C5A059] flex-shrink-0">
                  <img
                    src="/qr-demo/boda-memories-mesa1.svg"
                    alt="QR Mesa 1"
                    className="h-32 w-32 object-contain"
                  />
                </div>
                <div className="text-center sm:text-left space-y-2">
                  <span className="rounded-full bg-[#C5A059]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C5A059]">
                    Código QR de Mesa para Pruebas Físicas
                  </span>
                  <h3 className="font-serif text-xl font-bold text-[#FAF7F2]">
                    Escanea desde tu iPad o Smartphone
                  </h3>
                  <p className="text-xs text-[#FAF7F2]/80 leading-relaxed max-w-xl">
                    Este código apunta directamente al portal Memories con la <strong>Mesa 1</strong> preseleccionada. Pruébalo desde la cámara de tu iPhone o lector QR de Android.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-2 justify-center sm:justify-start">
                    <a
                      href="/qr-demo/boda-memories-mesa1.png"
                      download="qr-mesa1-aurevia.png"
                      className="inline-flex items-center gap-1.5 rounded bg-[#C5A059] px-3 py-1.5 text-xs font-bold text-[#14261F] hover:bg-[#FAF7F2] transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Descargar PNG HD
                    </a>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Tab 3: Testing Matrix */}
        {activeTab === 'matrix' && (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="font-serif text-2xl font-bold text-[#14261F] sm:text-3xl">
                Matriz de Pruebas &amp; Compatibilidad Multidispositivo
              </h2>
              <p className="mt-1 text-xs text-[#5C6660]">
                Resoluciones clave evaluadas según el protocolo de entrega.
              </p>
            </div>

            {/* Device Grid */}
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-[#C5A059]/30 bg-white p-4 text-center">
                <Smartphone className="mx-auto h-6 w-6 text-[#14261F]" />
                <h4 className="mt-2 text-sm font-bold text-[#14261F]">iPhone</h4>
                <p className="font-mono text-xs text-[#5C6660]">390 × 844 px</p>
                <span className="mt-2 inline-block rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  Mobile First ✓
                </span>
              </div>

              <div className="rounded-xl border border-[#C5A059]/30 bg-white p-4 text-center">
                <Smartphone className="mx-auto h-6 w-6 text-[#14261F]" />
                <h4 className="mt-2 text-sm font-bold text-[#14261F]">Android</h4>
                <p className="font-mono text-xs text-[#5C6660]">360 × 800 px</p>
                <span className="mt-2 inline-block rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  Mobile First ✓
                </span>
              </div>

              <div className="rounded-xl border border-[#C5A059]/30 bg-white p-4 text-center">
                <Tablet className="mx-auto h-6 w-6 text-[#14261F]" />
                <h4 className="mt-2 text-sm font-bold text-[#14261F]">iPad</h4>
                <p className="font-mono text-xs text-[#5C6660]">820 × 1180 px</p>
                <span className="mt-2 inline-block rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  Tablet Viewport ✓
                </span>
              </div>

              <div className="rounded-xl border border-[#C5A059]/30 bg-white p-4 text-center">
                <Monitor className="mx-auto h-6 w-6 text-[#14261F]" />
                <h4 className="mt-2 text-sm font-bold text-[#14261F]">Computador</h4>
                <p className="font-mono text-xs text-[#5C6660]">1920 × 1080 px</p>
                <span className="mt-2 inline-block rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  Escritorio HD ✓
                </span>
              </div>
            </div>

            {/* Checklist Matrix */}
            <div className="overflow-x-auto rounded-xl border border-[#C5A059]/30 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#C5A059]/20 bg-[#FAF7F2] font-serif text-[#14261F]">
                  <tr>
                    <th className="px-4 py-3 font-bold">Módulo Funcional</th>
                    <th className="px-4 py-3 font-bold">Fase</th>
                    <th className="px-4 py-3 font-bold">Estado Real</th>
                    <th className="px-4 py-3 font-bold">Prueba Emulada</th>
                    <th className="px-4 py-3 font-bold">Prueba Física</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {[
                    { name: '1. Inicio de sesión & Auth', phase: 'Fase 1', status: 'Operativo', emu: 'Aprobado (Chrome)', phys: 'Listo para iPad' },
                    { name: '2. Panel Administrativo & Dashboard', phase: 'Fase 1', status: 'Operativo', emu: 'Aprobado (1080p)', phys: 'Listo para PC/iPad' },
                    { name: '3. Invitaciones Digitales Públicas', phase: 'Fase 2', status: 'Operativo', emu: 'Aprobado (390×844)', phys: 'Verificado' },
                    { name: '4. Plantillas Personalizables (3)', phase: 'Fase 2', status: 'Operativo', emu: 'Aprobado (3 variantes)', phys: 'Verificado' },
                    { name: '5. Confirmación RSVP con Acompañantes', phase: 'Fase 3', status: 'Operativo', emu: 'Aprobado (E2E)', phys: 'Listo para probar' },
                    { name: '6. Gestión de Mesas & Asignación', phase: 'Fase 3', status: 'Operativo', emu: 'Aprobado', phys: 'Listo para probar' },
                    { name: '7. Generación & Lectura de QR', phase: 'Fase 3 & 4', status: 'Operativo', emu: 'Aprobado', phys: 'Escaneo con cámara' },
                    { name: '8. Carga Móvil de Fotografías', phase: 'Fase 4', status: 'Operativo', emu: 'Aprobado (E2E Test)', phys: 'Listo para iPhone/Android' },
                    { name: '9. Galería Colaborativa en Vivo', phase: 'Fase 4', status: 'Operativo', emu: 'Aprobado', phys: 'Listo para iPad/PC' },
                    { name: '10. Libro de Dedicatorias & Firmas', phase: 'Fase 4', status: 'Operativo', emu: 'Aprobado (Canvas táctil)', phys: 'Óptimo para iPad táctil' },
                    { name: '11. Moderación Administrativa', phase: 'Fase 4', status: 'Operativo', emu: 'Aprobado (Approve/Reject)', phys: 'Listo para PC' },
                    { name: '12. Descarga de Archivos / Álbum', phase: 'Fase 4', status: 'Operativo', emu: 'Aprobado (ZIP y PNG)', phys: 'Listo para PC' },
                  ].map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#FAF7F2]/50 transition-colors">
                      <td className="px-4 py-2.5 font-medium text-[#1F2421]">{row.name}</td>
                      <td className="px-4 py-2.5 text-[#5C6660]">{row.phase}</td>
                      <td className="px-4 py-2.5">
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {row.status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-[#5C6660]">{row.emu}</td>
                      <td className="px-4 py-2.5 text-[#14261F] font-medium">{row.phys}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 4: Admin Access */}
        {activeTab === 'admin' && (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="font-serif text-2xl font-bold text-[#14261F] sm:text-3xl">
                Módulos Administrativos Centralizados
              </h2>
              <p className="mt-1 text-xs text-[#5C6660]">
                Protegidos con autenticación Supabase y control estricto de roles.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Card className="border-[#C5A059]/30 bg-white p-6 space-y-3">
                <div className="flex items-center gap-2.5 text-[#14261F]">
                  <Lock className="h-5 w-5 text-[#C5A059]" />
                  <h3 className="font-serif text-lg font-bold">Inicio de Sesión</h3>
                </div>
                <p className="text-xs text-[#5C6660] leading-relaxed">
                  Acceso para organizadores y propietarios de eventos con Supabase Auth.
                </p>
                <div className="pt-2">
                  <Link to="/admin/login">
                    <Button variant="champagne" size="sm" className="w-full text-xs font-bold">
                      Ir a Iniciar Sesión (/admin/login)
                    </Button>
                  </Link>
                </div>
              </Card>

              <Card className="border-[#C5A059]/30 bg-white p-6 space-y-3">
                <div className="flex items-center gap-2.5 text-[#14261F]">
                  <Layers className="h-5 w-5 text-[#C5A059]" />
                  <h3 className="font-serif text-lg font-bold">Dashboard de Eventos</h3>
                </div>
                <p className="text-xs text-[#5C6660] leading-relaxed">
                  Visión general multi-evento, métricas de asistencia, almacenamiento y accesos directos al editor.
                </p>
                <div className="pt-2">
                  <Link to="/admin">
                    <Button variant="primary" size="sm" className="w-full text-xs font-bold">
                      Ir al Dashboard (/admin)
                    </Button>
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#C5A059]/20 bg-[#14261F] text-[#FAF7F2]/60 px-4 py-8 text-center text-xs">
        <div className="mx-auto max-w-5xl space-y-2">
          <p className="font-serif text-sm font-semibold text-[#C5A059]">AUREVIA PLATFORM · 2026</p>
          <p>
            Despliegue verificado en Netlify y ejecutable en red local para pruebas multidispositivo.
          </p>
        </div>
      </footer>
    </div>
  );
}
