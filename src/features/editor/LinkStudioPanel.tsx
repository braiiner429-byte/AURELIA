import { useMemo, useState, type ChangeEvent } from 'react';
import { formatSafeEventDate, normalizeEventDate } from '@/lib/eventDate.mjs';
import {
  AlertCircle,
  Check,
  Copy,
  Globe,
  Image as ImageIcon,
  Link2,
  MessageCircle,
  QrCode,
  Shield,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EventQrModal } from '@/features/events/components/EventQrModal';
import {
  checkSlugAvailability,
  uploadPrivateEventAsset,
  uploadPrivateOgImage,
} from '@/features/events/api/eventsApi';
import {
  buildEventDistributionLinks,
  getPublicOrigin,
  validatePublicSlug,
  type DistributionLinkItem,
} from '@/lib/publicLinks';
import type { EnabledModules } from '@/types/event.types';
import type { InvitationConfig } from '@/types/template.types';

interface LinkStudioPanelProps {
  hideLegacyPlay?: boolean;
  eventId: string;
  userId: string;
  slug: string;
  onSlugChange: (nextSlug: string) => void;
  config: InvitationConfig;
  onChange: (next: InvitationConfig) => void;
  enabledModules: EnabledModules;
  signedUrls: Record<string, string>;
  onSignedUrlAdded: (path: string, url: string) => void;
}

export function LinkStudioPanel({
  hideLegacyPlay,
  eventId,
  userId,
  slug,
  onSlugChange,
  config,
  onChange,
  enabledModules,
  signedUrls,
  onSignedUrlAdded,
}: LinkStudioPanelProps) {
  const linkSettings = config.linkSettings ?? {
    previousSlugs: [],
    ogTitle: '',
    ogDescription: '',
    ogImagePath: null,
    ogShowDate: true,
    ogIsPrivateGeneric: false,
    whatsappMessages: {},
  };

  const [slugDraft, setSlugDraft] = useState(slug);
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slugStatus, setSlugStatus] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrTarget, setQrTarget] = useState<DistributionLinkItem | null>(null);
  const [generatingOg, setGeneratingOg] = useState(false);
  const [ogMessage, setOgMessage] = useState<string | null>(null);

  const origin = getPublicOrigin();
  const displayOrigin = origin.replace(/^https?:\/\//, '');

  const patchLinks = (patch: Partial<typeof linkSettings>) => {
    onChange({
      ...config,
      linkSettings: { ...linkSettings, ...patch },
    });
  };

  const handleCheckAndApplySlug = async () => {
    const check = validatePublicSlug(slugDraft);
    setSlugDraft(check.normalized);
    if (!check.valid) {
      setSlugStatus({ tone: 'err', text: check.error ?? 'Enlace inválido.' });
      return;
    }

    setCheckingSlug(true);
    setSlugStatus(null);
    try {
      const { available } = await checkSlugAvailability(check.normalized, eventId);
      if (!available) {
        setSlugStatus({
          tone: 'err',
          text: 'Este enlace ya está siendo utilizado por otro evento. Prueba otra combinación.',
        });
        return;
      }

      if (slug && slug !== check.normalized) {
        const prevList = Array.from(
          new Set([...(linkSettings.previousSlugs ?? []), slug]),
        ).slice(-15);
        patchLinks({ previousSlugs: prevList });
      }
      onSlugChange(check.normalized);
      setSlugStatus({
        tone: 'ok',
        text: `Enlace "${check.normalized}" disponible y aplicado al borrador. Recuerda guardar y publicar.`,
      });
    } catch (err) {
      setSlugStatus({
        tone: 'err',
        text: err instanceof Error ? err.message : 'No fue posible validar disponibilidad.',
      });
    } finally {
      setCheckingSlug(false);
    }
  };

  const distributionLinks = useMemo(
    () =>
      buildEventDistributionLinks(
        slug,
        enabledModules,
        config.honorees || config.title,
        config.eventType,
        {
          playV2Enabled: !hideLegacyPlay && Boolean(config.playV2?.enabled),
          socialEnabled: Boolean(config.social?.enabled),
        },
      ),
    [
      slug,
      enabledModules,
      config.honorees,
      config.title,
      config.eventType,
      config.playV2?.enabled,
      hideLegacyPlay,
      config.social?.enabled,
    ],
  );

  const handleCopy = async (id: string, url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const handleUploadCustomOg = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setGeneratingOg(true);
    setOgMessage(null);
    try {
      const uploaded = await uploadPrivateEventAsset(eventId, userId, file, 'hero_cover');
      if (uploaded.signedUrl) onSignedUrlAdded(uploaded.storage_path, uploaded.signedUrl);
      patchLinks({ ogImagePath: uploaded.storage_path });
      setOgMessage('Imagen personalizada para compartir guardada.');
    } catch (err) {
      setOgMessage(err instanceof Error ? err.message : 'No se pudo subir la imagen.');
    } finally {
      setGeneratingOg(false);
    }
  };

  const handleGenerateOg1200x630 = async () => {
    setGeneratingOg(true);
    setOgMessage(null);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 630;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas no disponible.');

      const bg = config.theme.backgroundColor || '#FAF8F3';
      const primary = config.theme.primaryColor || '#193B32';
      const accent = config.theme.accentColor || '#B99A61';
      const textCol = config.theme.textColor || '#202320';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1200, 630);

      // Marco editorial
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(36, 36, 1128, 558);

      // Si hay foto de portada autorizada y no es evento privado genérico, dibujarla a la derecha
      const heroUrl =
        !linkSettings.ogIsPrivateGeneric && config.heroPhotoPath
          ? signedUrls[config.heroPhotoPath]
          : undefined;

      if (heroUrl) {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('load'));
            img.src = heroUrl;
          });
          ctx.save();
          ctx.beginPath();
          ctx.rect(720, 72, 408, 486);
          ctx.clip();
          const scale = Math.max(408 / img.width, 486 / img.height);
          const w = img.width * scale;
          const h = img.height * scale;
          ctx.drawImage(img, 720 + (408 - w) / 2, 72 + (486 - h) / 2, w, h);
          ctx.restore();
        } catch {
          // Si CORS impide dibujar la imagen externa, continuar con diseño tipográfico limpio
        }
      }

      const textMaxW = heroUrl ? 610 : 1040;
      const centerX = heroUrl ? 90 : 600;
      ctx.textAlign = heroUrl ? 'left' : 'center';

      // Monograma o etiqueta
      ctx.fillStyle = accent;
      ctx.font = 'bold 24px Georgia, serif';
      const monoText = linkSettings.ogIsPrivateGeneric
        ? 'INVITACIÓN PRIVADA'
        : (config.monogram || config.title).toUpperCase();
      ctx.fillText(monoText, centerX, 165, textMaxW);

      // Nombre de los anfitriones
      ctx.fillStyle = primary;
      ctx.font = 'bold 64px Georgia, serif';
      const mainTitle = linkSettings.ogIsPrivateGeneric
        ? 'Celebración Privada'
        : linkSettings.ogTitle.trim() || config.honorees || config.title;
      ctx.fillText(mainTitle, centerX, 265, textMaxW);

      // Subtítulo / descripción
      ctx.fillStyle = textCol;
      ctx.font = '26px sans-serif';
      const sub = linkSettings.ogIsPrivateGeneric
        ? 'Ingresa con tu enlace o código de acceso.'
        : linkSettings.ogDescription.trim() || config.subtitle || 'Estás cordialmente invitado';
      ctx.fillText(sub, centerX, 340, textMaxW);

      // Fecha si está autorizada
      if (linkSettings.ogShowDate && !linkSettings.ogIsPrivateGeneric && normalizeEventDate(config.eventDate)) {
        const dateStr = formatSafeEventDate(config.eventDate, {
          day: 'numeric', month: 'long', year: 'numeric',
        });
        ctx.fillStyle = accent;
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(dateStr.toUpperCase(), centerX, 425, textMaxW);
      }

      // Enlace corto al pie
      ctx.fillStyle = textCol;
      ctx.globalAlpha = 0.65;
      ctx.font = '20px monospace';
      ctx.fillText(`${displayOrigin}/${slug}`, centerX, 520, textMaxW);
      ctx.globalAlpha = 1;

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.9),
      );
      if (!blob) throw new Error('No se pudo exportar la portada.');

      const uploaded = await uploadPrivateOgImage(eventId, blob);
      if (uploaded.signedUrl) onSignedUrlAdded(uploaded.storagePath, uploaded.signedUrl);
      patchLinks({ ogImagePath: uploaded.storagePath });
      setOgMessage('Portada Open Graph 1200×630 generada y guardada en Supabase Storage.');
    } catch (err) {
      setOgMessage(err instanceof Error ? err.message : 'Error al generar portada Open Graph.');
    } finally {
      setGeneratingOg(false);
    }
  };

  const ogPreviewImageUrl = linkSettings.ogImagePath
    ? signedUrls[linkSettings.ogImagePath]
    : !linkSettings.ogIsPrivateGeneric && config.heroPhotoPath
      ? signedUrls[config.heroPhotoPath]
      : undefined;

  const previewTitle = linkSettings.ogIsPrivateGeneric
    ? 'Invitación Privada'
    : linkSettings.ogTitle.trim() || `${config.honorees} · ${config.title}`;

  const previewDesc = linkSettings.ogIsPrivateGeneric
    ? 'Accede con tu enlace personal o PIN de invitado.'
    : linkSettings.ogDescription.trim() ||
      config.subtitle ||
      'Abre tu invitación digital, confirma tu asistencia y descubre los detalles.';

  return (
    <div className="space-y-6">
      {/* 1. PERSONALIZAR ENLACE AMIGABLE */}
      <div className="space-y-3 rounded-2xl border border-champagne/40 bg-ivory-soft p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emeraldDeep">
            <Link2 className="h-4 w-4 text-champagne-dark" />
            Enlace Corto de tu Celebración
          </p>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-graphite-muted">
            <Globe className="h-3 w-3 text-champagne-dark" />
            {displayOrigin}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-1 items-center overflow-hidden rounded-xl border border-champagne/40 bg-white">
            <span className="border-r border-champagne/25 bg-ivory-soft px-3 py-2 font-mono text-xs text-graphite-muted">
              {displayOrigin}/
            </span>
            <input
              type="text"
              value={slugDraft}
              onChange={(e) => setSlugDraft(e.target.value)}
              placeholder="valeria-y-alejandro"
              className="w-full px-3 py-2 font-mono text-xs font-semibold text-emeraldDeep focus:outline-none"
            />
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => void handleCheckAndApplySlug()}
            isLoading={checkingSlug}
          >
            Verificar y Aplicar
          </Button>
        </div>

        {slugStatus && (
          <p
            className={`flex items-center gap-1.5 text-xs font-semibold ${
              slugStatus.tone === 'ok' ? 'text-emerald-800' : 'text-red-700'
            }`}
          >
            {slugStatus.tone === 'ok' ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5" />
            )}
            {slugStatus.text}
          </p>
        )}

        {(linkSettings.previousSlugs?.length ?? 0) > 0 && (
          <p className="text-[11px] text-graphite-muted">
            Enlaces anteriores conservados:{' '}
            <span className="font-mono">{linkSettings.previousSlugs?.join(', ')}</span>
          </p>
        )}
      </div>

      {/* 2. OPEN GRAPH Y VISTA PREVIA EN WHATSAPP */}
      <div className="space-y-4 rounded-2xl border border-champagne/35 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emeraldDeep">
              <ImageIcon className="h-4 w-4 text-champagne-dark" />
              Vista Previa para WhatsApp y Redes (Open Graph 1200×630)
            </p>
            <p className="text-[11px] text-graphite-muted">
              Personaliza cómo se ve la tarjeta cuando compartes el enlace en WhatsApp o Telegram.
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-champagne/40 bg-ivory-soft px-3 py-1 text-[11px] font-semibold text-emeraldDeep">
            <Shield className="h-3.5 w-3.5 text-champagne-dark" />
            <input
              type="checkbox"
              checked={linkSettings.ogIsPrivateGeneric}
              onChange={(e) => patchLinks({ ogIsPrivateGeneric: e.target.checked })}
              className="accent-emeraldDeep"
            />
            Portada genérica (evento privado)
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-emeraldDeep">
              Título al compartir
            </label>
            <input
              type="text"
              value={linkSettings.ogTitle}
              onChange={(e) => patchLinks({ ogTitle: e.target.value })}
              placeholder={`${config.honorees} · ${config.title}`}
              className="w-full rounded-xl border border-champagne/35 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-emeraldDeep">
              Descripción breve
            </label>
            <input
              type="text"
              value={linkSettings.ogDescription}
              onChange={(e) => patchLinks({ ogDescription: e.target.value })}
              placeholder={config.subtitle || 'Estás cordialmente invitado'}
              className="w-full rounded-xl border border-champagne/35 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            size="sm"
            onClick={() => void handleGenerateOg1200x630()}
            isLoading={generatingOg}
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            Generar Portada 1200×630
          </Button>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-champagne/40 bg-ivory-soft px-4 py-2 text-xs font-semibold text-emeraldDeep hover:bg-ivory-muted">
            <Upload className="h-3.5 w-3.5" />
            Subir imagen propia
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleUploadCustomOg(e)}
              className="hidden"
            />
          </label>

          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-graphite-muted">
            <input
              type="checkbox"
              checked={linkSettings.ogShowDate}
              onChange={(e) => patchLinks({ ogShowDate: e.target.checked })}
              className="accent-emeraldDeep"
            />
            Mostrar fecha en portada
          </label>
        </div>

        {ogMessage && <p className="text-xs font-semibold text-emerald-800">{ogMessage}</p>}

        {/* Simulación tarjeta WhatsApp */}
        <div className="rounded-2xl bg-[#E5DDD5] p-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#54656F]">
            Simulación de vista previa en WhatsApp
          </p>
          <div className="max-w-sm overflow-hidden rounded-xl bg-white shadow-sm">
            {ogPreviewImageUrl ? (
              <img
                src={ogPreviewImageUrl}
                alt="Vista previa Open Graph"
                className="aspect-[1200/630] w-full object-cover"
              />
            ) : (
              <div
                className="flex aspect-[1200/630] items-center justify-center px-6 text-center"
                style={{
                  backgroundColor: config.theme.primaryColor,
                  color: '#FAF8F3',
                }}
              >
                <div>
                  <p className="font-display text-xs tracking-[0.25em] text-[#B99A61]">
                    {config.monogram || 'AUREVIA'}
                  </p>
                  <p className="mt-1 font-serif text-2xl font-bold">{previewTitle}</p>
                </div>
              </div>
            )}
            <div className="space-y-0.5 p-3">
              <p className="truncate text-xs font-bold text-[#111B21]">{previewTitle}</p>
              <p className="line-clamp-2 text-[11px] text-[#667781]">{previewDesc}</p>
              <p className="truncate text-[10px] text-[#8696A0]">
                {displayOrigin}/{slug}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. CENTRO DE DISTRIBUCIÓN DE ENLACES Y MENSAJES WHATSAPP */}
      <div className="space-y-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emeraldDeep">
            Centro de Distribución del Evento
          </p>
          <p className="text-[11px] text-graphite-muted">
            Únicamente se muestran los accesos de los módulos habilitados para este evento.
          </p>
        </div>

        <div className="space-y-3">
          {distributionLinks
            .filter((item) => item.enabled)
            .map((item) => {
              const customMsg =
                linkSettings.whatsappMessages?.[item.id] ?? item.defaultWhatsappMessage;
              const waHref = `https://wa.me/?text=${encodeURIComponent(customMsg)}`;

              return (
                <div
                  key={item.id}
                  className="space-y-2.5 rounded-2xl border border-champagne/35 bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-emeraldDeep">{item.label}</p>
                      <p className="text-[11px] text-graphite-muted">{item.description}</p>
                      <p className="mt-1 break-all font-mono text-[11px] font-semibold text-champagne-dark">
                        {item.fullUrl}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void handleCopy(item.id, item.fullUrl)}
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="mr-1 h-3 w-3" /> Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="mr-1 h-3 w-3" /> Copiar
                          </>
                        )}
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setQrTarget(item)}
                      >
                        <QrCode className="mr-1 h-3 w-3" /> Código QR
                      </Button>

                      <a
                        href={waHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#193B32] px-3 py-1.5 text-[11px] font-semibold text-[#FAF8F3] hover:bg-[#235044]"
                      >
                        <MessageCircle className="h-3 w-3" />
                        WhatsApp
                      </a>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-graphite-muted">
                      Mensaje editable para WhatsApp
                    </label>
                    <textarea
                      rows={2}
                      value={customMsg}
                      onChange={(e) =>
                        patchLinks({
                          whatsappMessages: {
                            ...(linkSettings.whatsappMessages ?? {}),
                            [item.id]: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded-xl border border-champagne/30 bg-ivory-soft px-3 py-2 text-xs text-graphite"
                    />
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {qrTarget && (
        <EventQrModal
          title={`${config.title} · ${qrTarget.label}`}
          slug={slug}
          customUrl={qrTarget.fullUrl}
          subtitle={qrTarget.ctaLabel}
          onClose={() => setQrTarget(null)}
        />
      )}
    </div>
  );
}
