import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { jsPDF } from 'jspdf';
import { CheckCircle2, Download, FileText, QrCode, ScanLine } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { getEventById } from '@/features/events/api/eventsApi';
import { getTablesBoardData } from '@/features/tables/api/tablesApi';
import { resolveInvitationConfig } from '@/types/template.types';

type PrintableFormat = 'table_tent' | 'welcome_poster' | 'digital_screen';

const COMMERCIAL_SLOGANS = [
  'CAPTURA. COMPARTE. CELEBRA.',
  'Comparte los mejores momentos',
  'Escanea, captura y comparte',
  'Ayúdanos a construir nuestros recuerdos',
  'Tus fotografías también cuentan esta historia',
] as const;

export function AdminPrintablesPage() {
  const { eventId = '' } = useParams<{ eventId: string }>();

  const eventQuery = useQuery({
    queryKey: ['events', 'detail', eventId],
    queryFn: () => getEventById(eventId),
    enabled: Boolean(eventId),
  });

  const tablesQuery = useQuery({
    queryKey: ['event-tables', eventId],
    queryFn: () => getTablesBoardData(eventId),
    enabled: Boolean(eventId),
  });

  const [format, setFormat] = useState<PrintableFormat>('table_tent');
  const [slogan, setSlogan] = useState<string>(COMMERCIAL_SLOGANS[0]);
  const [qrScope, setQrScope] = useState<'general' | 'table'>('general');
  const [selectedTableNumber, setSelectedTableNumber] = useState<number>(1);
  const [scanVerifiedText, setScanVerifiedText] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const event = eventQuery.data;
  const config = useMemo(
    () => (event ? resolveInvitationConfig(event, event.draft_config) : null),
    [event],
  );

  const tables = tablesQuery.data?.tables ?? [];

  useEffect(() => {
    if (tables.length > 0 && !tables.some((t) => t.table_number === selectedTableNumber)) {
      setSelectedTableNumber(tables[0]?.table_number ?? 1);
    }
  }, [tables, selectedTableNumber]);

  const [qrTargetMode, setQrTargetMode] = useState<'memories' | 'camera'>('camera');

  const targetUrl = useMemo(() => {
    if (!event) return '';
    const base = window.location.origin;
    const path = qrTargetMode === 'camera' ? `/${event.slug}/camara` : `/e/${event.slug}/memories`;
    return qrScope === 'table' ? `${base}${path}?mesa=${selectedTableNumber}` : `${base}${path}`;
  }, [event, qrScope, selectedTableNumber, qrTargetMode]);

  // Renderizado Canvas de alta resolución preservando zona de silencio y contraste QR
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !config || !event || !targetUrl) return;

    const render = async () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const primary = config.theme.primaryColor || '#14261F';
      const secondary = config.theme.secondaryColor || '#C5A059';
      const bg = config.theme.backgroundColor || '#FAF7F2';
      const honorees = config.honorees || event.title;
      const monogram = config.monogram || 'A';

      if (format === 'table_tent') {
        // Hoja Carta Horizontal: 4 centros de mesa (2x2)
        canvas.width = 2200;
        canvas.height = 1700;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const qrCanvas = document.createElement('canvas');
        await QRCode.toCanvas(qrCanvas, targetUrl, {
          width: 340,
          margin: 4,
          errorCorrectionLevel: 'M',
          color: { dark: '#14261F', light: '#FFFFFF' },
        });

        const cellW = canvas.width / 2;
        const cellH = canvas.height / 2;

        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 2; col++) {
            const ox = col * cellW;
            const oy = row * cellH;

            ctx.fillStyle = bg;
            ctx.fillRect(ox + 20, oy + 20, cellW - 40, cellH - 40);

            ctx.strokeStyle = secondary;
            ctx.lineWidth = 4;
            ctx.strokeRect(ox + 38, oy + 38, cellW - 76, cellH - 76);

            ctx.fillStyle = primary;
            ctx.textAlign = 'center';
            ctx.font = 'bold 26px Georgia, serif';
            ctx.fillText(monogram, ox + cellW / 2, oy + 100);

            ctx.font = 'bold 42px Georgia, serif';
            ctx.fillText(honorees.slice(0, 32), ox + cellW / 2, oy + 158);

            ctx.fillStyle = secondary;
            ctx.font = 'bold 24px sans-serif';
            ctx.fillText(slogan.toUpperCase(), ox + cellW / 2, oy + 204);

            // Zona blanca de silencio alrededor del QR
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(ox + cellW / 2 - 185, oy + 235, 370, 370);
            ctx.drawImage(qrCanvas, ox + cellW / 2 - 170, oy + 250, 340, 340);

            ctx.fillStyle = primary;
            ctx.font = '24px sans-serif';
            const footerLabel =
              qrScope === 'table'
                ? `Mesa #${selectedTableNumber} · Escanea, captura y comparte`
                : 'AUREVIA MEMORIES · Escanea, captura y comparte';
            ctx.fillText(footerLabel, ox + cellW / 2, oy + 665);
          }
        }

        // Líneas guía de corte
        ctx.strokeStyle = '#CCCCCC';
        ctx.setLineDash([12, 12]);
        ctx.beginPath();
        ctx.moveTo(cellW, 0);
        ctx.lineTo(cellW, canvas.height);
        ctx.moveTo(0, cellH);
        ctx.lineTo(canvas.width, cellH);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (format === 'welcome_poster') {
        // Cartel de Bienvenida Carta Vertical
        canvas.width = 1700;
        canvas.height = 2200;
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = secondary;
        ctx.lineWidth = 8;
        ctx.strokeRect(70, 70, canvas.width - 140, canvas.height - 140);

        ctx.textAlign = 'center';
        ctx.fillStyle = secondary;
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText('AUREVIA MEMORIES', canvas.width / 2, 200);

        ctx.fillStyle = primary;
        ctx.font = 'bold 74px Georgia, serif';
        ctx.fillText(monogram, canvas.width / 2, 330);

        ctx.font = 'bold 88px Georgia, serif';
        ctx.fillText(honorees.slice(0, 28), canvas.width / 2, 470);

        ctx.fillStyle = secondary;
        ctx.font = 'bold 42px Georgia, serif';
        ctx.fillText(slogan, canvas.width / 2, 590);

        const qrCanvas = document.createElement('canvas');
        await QRCode.toCanvas(qrCanvas, targetUrl, {
          width: 780,
          margin: 4,
          errorCorrectionLevel: 'M',
          color: { dark: '#14261F', light: '#FFFFFF' },
        });

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(canvas.width / 2 - 420, 700, 840, 840);
        ctx.drawImage(qrCanvas, canvas.width / 2 - 390, 730, 780, 780);

        ctx.fillStyle = primary;
        ctx.font = '34px sans-serif';
        ctx.fillText('Ayúdanos a construir nuestros recuerdos', canvas.width / 2, 1690);
        ctx.font = '28px sans-serif';
        ctx.fillStyle = '#5C6660';
        ctx.fillText('Tus fotografías también cuentan esta historia', canvas.width / 2, 1760);
      } else {
        // Pantalla Digital 16:9
        canvas.width = 1920;
        canvas.height = 1080;
        ctx.fillStyle = primary;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = secondary;
        ctx.lineWidth = 6;
        ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96);

        ctx.textAlign = 'left';
        ctx.fillStyle = secondary;
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText('AUREVIA MEMORIES', 130, 210);

        ctx.fillStyle = '#FAF7F2';
        ctx.font = 'bold 68px Georgia, serif';
        ctx.fillText(honorees.slice(0, 30), 130, 350, 980);

        ctx.fillStyle = secondary;
        ctx.font = 'bold 38px Georgia, serif';
        ctx.fillText(slogan, 130, 455, 980);

        ctx.fillStyle = '#EFE4CD';
        ctx.font = '32px sans-serif';
        ctx.fillText('Escanea, captura y comparte tus fotos en vivo.', 130, 560);
        ctx.fillText('Tus fotografías también cuentan esta historia.', 130, 620);

        const qrCanvas = document.createElement('canvas');
        await QRCode.toCanvas(qrCanvas, targetUrl, {
          width: 560,
          margin: 4,
          errorCorrectionLevel: 'M',
          color: { dark: '#14261F', light: '#FFFFFF' },
        });

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(1210, 220, 600, 600);
        ctx.drawImage(qrCanvas, 1230, 240, 560, 560);
      }

      setScanVerifiedText(null);
    };

    void render();
  }, [config, event, format, slogan, targetUrl, qrScope, selectedTableNumber]);

  const verifyRealQrScan = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const scanW = format === 'table_tent' ? Math.floor(canvas.width / 2) : canvas.width;
    const scanH = format === 'table_tent' ? Math.floor(canvas.height / 2) : canvas.height;
    const imgData = ctx.getImageData(0, 0, scanW, scanH);
    const decoded = jsQR(imgData.data, imgData.width, imgData.height);
    if (decoded?.data) {
      setScanVerifiedText(`QR escaneable verificado: ${decoded.data}`);
    } else {
      setScanVerifiedText('No se detectó el patrón QR en la imagen.');
    }
  };

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !event) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `QR_${format}_${event.slug}.png`;
    a.click();
  };

  const downloadPdf = () => {
    const canvas = canvasRef.current;
    if (!canvas || !event) return;
    const dataUrl = canvas.toDataURL('image/png');

    if (format === 'table_tent') {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'letter' });
      doc.addImage(dataUrl, 'PNG', 0, 0, 279.4, 215.9);
      doc.save(`CentrosMesa_QR_${event.slug}.pdf`);
    } else if (format === 'welcome_poster') {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
      doc.addImage(dataUrl, 'PNG', 0, 0, 215.9, 279.4);
      doc.save(`CartelBienvenida_QR_${event.slug}.pdf`);
    } else {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'px', format: [1920, 1080] });
      doc.addImage(dataUrl, 'PNG', 0, 0, 1920, 1080);
      doc.save(`Pantalla16x9_QR_${event.slug}.pdf`);
    }
  };

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-emeraldDeep">
            {event ? `Material Publicitario QR · ${event.title}` : 'Material Publicitario QR'}
          </h1>
          <p className="text-xs text-graphite-muted">
            Centros de mesa (4×Carta), Cartel de bienvenida (Carta) y Pantalla 16:9 listos para impresión
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/admin/events/${eventId}`}
            className="rounded-full border border-graphite/15 bg-white px-4 py-2 text-xs font-semibold text-graphite"
          >
            ← Director
          </Link>
          <button
            type="button"
            onClick={verifyRealQrScan}
            className="inline-flex items-center gap-1.5 rounded-full border border-emeraldDeep/25 bg-white px-4 py-2 text-xs font-semibold text-emeraldDeep"
          >
            <ScanLine className="h-3.5 w-3.5" />
            Probar lectura QR
          </button>
          <button
            type="button"
            onClick={downloadPng}
            className="inline-flex items-center gap-1.5 rounded-full border border-champagne bg-white px-4 py-2 text-xs font-semibold text-champagne-dark"
          >
            <Download className="h-3.5 w-3.5" />
            Descargar PNG
          </button>
          <button
            type="button"
            onClick={downloadPdf}
            className="inline-flex items-center gap-1.5 rounded-full bg-emeraldDeep px-4 py-2 text-xs font-semibold text-white"
          >
            <FileText className="h-3.5 w-3.5" />
            Descargar PDF
          </button>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm lg:col-span-4">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-champagne-dark" />
            <h3 className="font-serif text-lg text-emeraldDeep">Configurar Pieza</h3>
          </div>

          <div>
            <label className="block text-xs font-medium text-graphite/80">Formato</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as PrintableFormat)}
              className="mt-1 w-full rounded-xl border border-graphite/15 bg-ivory-soft px-3 py-2 text-xs"
            >
              <option value="table_tent">A. Centros de mesa (4 por Carta horizontal)</option>
              <option value="welcome_poster">B. Cartel de bienvenida (Carta vertical)</option>
              <option value="digital_screen">C. Pantalla digital (16:9)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-graphite/80">Mensaje principal</label>
            <select
              value={slogan}
              onChange={(e) => setSlogan(e.target.value)}
              className="mt-1 w-full rounded-xl border border-graphite/15 bg-ivory-soft px-3 py-2 text-xs"
            >
              {COMMERCIAL_SLOGANS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-graphite/80">Destino del Código QR</label>
            <select
              value={qrTargetMode}
              onChange={(e) => setQrTargetMode(e.target.value as 'camera' | 'memories')}
              className="mt-1 w-full rounded-xl border border-graphite/15 bg-ivory-soft px-3 py-2 text-xs"
            >
              <option value="camera">Directo a Cabina Fotográfica (/{event?.slug}/camara)</option>
              <option value="memories">Portal de Subida y Galería (/e/{event?.slug}/memories)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-graphite/80">Alcance del QR</label>
            <select
              value={qrScope}
              onChange={(e) => setQrScope(e.target.value as 'general' | 'table')}
              className="mt-1 w-full rounded-xl border border-graphite/15 bg-ivory-soft px-3 py-2 text-xs"
            >
              <option value="general">QR General del Evento</option>
              <option value="table">QR Identificado por Mesa</option>
            </select>
          </div>

          {qrScope === 'table' && (
            <div>
              <label className="block text-xs font-medium text-graphite/80">Número de Mesa</label>
              <select
                value={selectedTableNumber}
                onChange={(e) => setSelectedTableNumber(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-graphite/15 bg-ivory-soft px-3 py-2 text-xs"
              >
                {tables.length > 0 ? (
                  tables.map((t) => (
                    <option key={t.id} value={t.table_number}>
                      Mesa #{t.table_number} · {t.table_name}
                    </option>
                  ))
                ) : (
                  <option value={1}>Mesa #1</option>
                )}
              </select>
            </div>
          )}

          <div className="rounded-2xl bg-ivory-soft p-3 text-[11px] text-graphite/75">
            <p className="font-semibold text-emeraldDeep">Destino del QR:</p>
            <p className="mt-1 break-all font-mono">{targetUrl}</p>
          </div>

          {scanVerifiedText && (
            <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="break-all">{scanVerifiedText}</span>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-graphite/10 bg-white p-5 shadow-sm lg:col-span-8">
          <p className="mb-3 text-xs font-medium text-graphite/60">
            Vista previa generada en alta resolución (PNG / PDF)
          </p>
          <div className="flex items-center justify-center overflow-auto rounded-2xl border border-graphite/10 bg-ivory-muted p-4">
            <canvas ref={canvasRef} className="max-h-[640px] max-w-full rounded-lg shadow-md" />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
