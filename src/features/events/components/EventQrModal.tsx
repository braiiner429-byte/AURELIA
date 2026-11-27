import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { getPublicOrigin } from '@/lib/publicLinks';

interface EventQrModalProps {
  title: string;
  slug: string;
  customUrl?: string;
  subtitle?: string;
  onClose: () => void;
}

export function EventQrModal({
  title,
  slug,
  customUrl,
  subtitle,
  onClose,
}: EventQrModalProps) {
  const publicUrl = customUrl ?? `${getPublicOrigin()}/${slug}`;
  const [pngUrl, setPngUrl] = useState<string>('');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(publicUrl, {
      width: 512,
      margin: 2,
      color: { dark: '#14261F', light: '#FAF7F2' },
    }).then((url) => {
      if (active) setPngUrl(url);
    });

    QRCode.toString(publicUrl, {
      type: 'svg',
      margin: 2,
      color: { dark: '#14261F', light: '#FAF7F2' },
    }).then((svg) => {
      if (active) setSvgMarkup(svg);
    });

    return () => {
      active = false;
    };
  }, [publicUrl]);

  async function handleCopy() {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  function handleDownloadSvg() {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qr-${slug}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <Card className="w-full max-w-md p-6 text-center">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-emeraldDeep">
            <QrCode className="h-4 w-4 text-champagne-dark" />
            <h3 className="font-serif text-2xl font-bold">Código QR de Invitación</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-graphite-muted hover:bg-ivory-muted"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs font-semibold text-emeraldDeep">{title}</p>
        {subtitle && <p className="mt-0.5 text-[11px] text-champagne-dark">{subtitle}</p>}
        <p className="mt-1 break-all font-mono text-[10px] text-graphite-muted">{publicUrl}</p>

        <div className="my-5 flex justify-center">
          {pngUrl ? (
            <img
              src={pngUrl}
              alt={`QR ${slug}`}
              className="h-52 w-52 rounded-2xl border border-champagne/60 p-2 shadow-luxury"
            />
          ) : (
            <div className="flex h-52 w-52 items-center justify-center rounded-2xl border border-champagne/40 text-xs text-graphite-muted">
              Generando QR...
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void handleCopy()}>
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copiado' : 'Copiar Enlace'}
          </Button>
          {pngUrl && (
            <a href={pngUrl} download={`qr-${slug}.png`}>
              <Button variant="primary" size="sm" type="button">
                <Download className="h-3.5 w-3.5" />
                PNG
              </Button>
            </a>
          )}
          <Button variant="champagne" size="sm" onClick={handleDownloadSvg}>
            <Download className="h-3.5 w-3.5" />
            SVG
          </Button>
        </div>
      </Card>
    </div>
  );
}
