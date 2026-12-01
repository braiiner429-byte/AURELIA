import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Monitor, Smartphone, Sparkles, Camera } from 'lucide-react';
import { createDefaultSocialConfig } from '@/features/social/types';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import {
  createDefaultInvitationConfig,
  TEMPLATE_PRESETS,
  type TemplateId,
} from '@/types/template.types';

export function DemoInvitationViewPage() {
  const { templateId } = useParams<{ templateId: string }>();
  const [viewport, setViewport] = useState<'mobile' | 'desktop'>('desktop');

  const validTemplateId: TemplateId =
    templateId === 'royal_emerald' || templateId === 'golden_night' || templateId === 'luxury_classic'
      ? templateId
      : 'luxury_classic';

  const preset = TEMPLATE_PRESETS[validTemplateId];

  // Configuración de demostración enriquecida
  const config = createDefaultInvitationConfig(validTemplateId, {
    title: preset.defaultCopy.title,
    subtitle: preset.defaultCopy.subtitle,
    honorees: preset.defaultCopy.honorees,
    eventType: preset.suggestedEventType,
    eventDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 45).toISOString(),
    timezone: 'America/Bogota',
    location: {
      venueName:
        validTemplateId === 'luxury_classic'
          ? 'Hacienda San Gabriel'
          : validTemplateId === 'royal_emerald'
            ? 'Palacio de Cristal Real'
            : 'Sky Ballroom 50',
      address:
        validTemplateId === 'luxury_classic'
          ? 'Km 5 Vía Campestre'
          : validTemplateId === 'royal_emerald'
            ? 'Av. Las Palmas #45-12'
            : 'Piso 50, Torre Financiera',
      googleMapsUrl: 'https://maps.google.com',
      wazeUrl: 'https://waze.com',
    },
    dressCode: {
      title: preset.defaultCopy.dressCodeTitle,
      description: preset.defaultCopy.dressCodeDescription,
      paletteNotes: preset.hasBotanicalAccents
        ? 'Acentos botánicos verde esmeralda y oro champán'
        : 'Colores formales de noche',
    },
  });

  // Habilitar RSVP, Aurevia Social y todas las secciones para la demostración
  config.sections = config.sections.map((s) => ({ ...s, enabled: true }));
  config.social = createDefaultSocialConfig({ enabled: true });

  return (
    <div className="min-h-screen" style={{ backgroundColor: config.theme.backgroundColor }}>
      {/* Barra superior de controles del demostrador */}
      <header className="sticky top-0 z-50 border-b border-champagne/40 bg-emeraldDeep/95 backdrop-blur-md px-4 py-2.5 text-ivory">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/demo"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-champagne-light hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Centro de Pruebas</span>
            </Link>
            <span className="hidden sm:inline-block text-xs text-white/40">|</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne/40 bg-champagne/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-champagne">
              <Sparkles className="h-3 w-3" />
              {preset.name} ({preset.occasion})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center rounded-lg border border-champagne/30 bg-black/20 p-0.5">
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewport === 'desktop' ? 'bg-champagne text-emeraldDeep font-bold' : 'text-ivory/70 hover:text-white'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>PC</span>
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewport === 'mobile' ? 'bg-champagne text-emeraldDeep font-bold' : 'text-ivory/70 hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Móvil</span>
              </button>
            </div>

            <Link
              to="/social/boda-valeria-alejandro"
              className="inline-flex items-center gap-1 rounded-md bg-champagne px-3 py-1 text-xs font-bold text-emeraldDeep hover:bg-champagne-light transition-colors"
            >
              <Camera className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Explorar</span> Aurevia Social
            </Link>
          </div>
        </div>
      </header>

      {/* Renderizado responsive */}
      <main className="mx-auto transition-all duration-300">
        <UniversalInvitationRenderer
          config={config}
          signedUrls={{}}
          viewportMode={viewport}
          isDraftPreview={false}
          slug="boda-valeria-alejandro"
        />
      </main>
    </div>
  );
}
