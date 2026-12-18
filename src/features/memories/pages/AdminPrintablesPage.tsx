import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import jsQR from 'jsqr';
import JSZip from 'jszip';
import { ArrowLeft, Download, ExternalLink, Package, ScanLine } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { getEventDirectorReturnPath } from '@/features/events/pages/EventDirectorPage';
import { getEventById, resolveSignedUrlsForPaths } from '@/features/events/api/eventsApi';
import type { EventRecord } from '@/types/event.types';
import { getTablesBoardData } from '@/features/tables/api/tablesApi';
import { getPlaySettings } from '@/features/play-individual/PlayOperations';
import { resolveInvitationConfig } from '@/types/template.types';
import { exportPrintPdf, exportPrintPng, prepareArtwork, renderPrintCanvas, type PrintArtwork } from '../printStudioCanvas';
import { availablePrintPurposes, categoryNames, commercialPrintBlock, commercialPrintOrigin, printCameraNotice, printCategory, printDesigns, printFormats, printableTarget, printPurposes, type PrintFormat, type PrintPurpose } from '../printStudioCatalog';

const field = 'mt-1.5 w-full rounded-xl border border-[#D9C8B3] bg-[#FFFDFA] px-3 py-2.5 text-sm text-[#342D27]';
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#D9C8B3] bg-[#FFFDFA] px-4 py-2 text-sm font-semibold text-[#68574A] hover:bg-[#EDE2D2] disabled:opacity-50';
const panel = 'space-y-3 rounded-3xl border border-[#E5D8C5] bg-[#FFFDFA] p-4 sm:p-5';

function downloadBlob(blob: Blob, name: string) {
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function paleColor(hex: string) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return '#FAF7F2';
  return '#' + [1, 3, 5].map((index) => Math.round(parseInt(hex.slice(index, index + 2), 16) * 0.12 + 255 * 0.88).toString(16).padStart(2, '0')).join('');
}

function darkInk(hex: string) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return '#342D27';
  const [r, g, b] = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b <= 108 ? hex : '#342D27';
}

function readPrintPreferences(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown> | null;
  } catch {
    return null;
  }
}

function readColor(value: unknown): string | null {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : null;
}

export function PrintStudio({ event, playEnabled = false, tables = [] }: {
  event: EventRecord;
  playEnabled?: boolean;
  tables?: { id: string; table_number: number; table_name: string }[];
}) {
  const preferencesKey = `aurevia:print-studio:v1:${event.id}`;
  const [initial] = useState(() => readPrintPreferences(preferencesKey));
  const [mode, setMode] = useState<'commercial' | 'local'>('commercial');
  const [purpose, setPurpose] = useState<PrintPurpose>(Object.keys(printPurposes).includes(String(initial?.purpose)) ? initial?.purpose as PrintPurpose : 'social');
  const [designIndex, setDesignIndex] = useState(typeof initial?.designIndex === 'number' && [0, 1, 2].includes(initial.designIndex) ? initial.designIndex : 0);
  const [format, setFormat] = useState<PrintFormat>(Object.keys(printFormats).includes(String(initial?.format)) ? initial?.format as PrintFormat : 'table_tent');
  const [view, setView] = useState<'sheet' | 'piece'>('sheet');
  const [table, setTable] = useState(0);
  const [cut, setCut] = useState(initial?.cut !== false);
  const [title, setTitle] = useState<string | null>(typeof initial?.title === 'string' ? initial.title.slice(0, 96) : null);
  const [note, setNote] = useState<string | null>(typeof initial?.note === 'string' ? initial.note.slice(0, 120) : null);
  const [primary, setPrimary] = useState(() => readColor(initial?.primary));
  const [accent, setAccent] = useState(() => readColor(initial?.accent));
  const [paper, setPaper] = useState(() => readColor(initial?.paper));
  const [feedback, setFeedback] = useState('');
  const [renderError, setRenderError] = useState('');
  const [busy, setBusy] = useState(false);
  const [rendered, setRendered] = useState<object | null>(null);
  const sheet = useRef<HTMLCanvasElement>(null);
  const piece = useRef<HTMLCanvasElement>(null);
  const thumbnails = useRef<(HTMLCanvasElement | null)[]>([]);

  const config = useMemo(() => resolveInvitationConfig(event, mode === 'commercial' ? event.published_config ?? event.draft_config : event.draft_config), [event, mode]);
  const category = printCategory(config);
  const catalog = printDesigns[category];
  const design = catalog[designIndex] ?? catalog[0];
  const purposes = availablePrintPurposes(event, config, playEnabled);
  const action = purposes.includes(purpose) ? purpose : purposes[0];
  const message = printPurposes[action];
  const effectiveTitle = purpose === action ? title ?? message.title : message.title;
  const effectiveNote = purpose === action ? note ?? message.note : message.note;
  const configuredOrigin = commercialPrintOrigin(import.meta.env.VITE_PUBLIC_DOMAIN?.trim() || import.meta.env.VITE_PUBLIC_SITE_URL);
  const block = mode === 'commercial' ? commercialPrintBlock(event, configuredOrigin) : null;
  const origin = mode === 'local' ? window.location.origin : configuredOrigin;
  const selectedTable = event.enabled_modules.tables && tables.some((row) => row.table_number === table) ? table : undefined;
  const target = origin && !block ? printableTarget(origin, event, action, selectedTable) : null;
  const cameraNotice = action === 'camera' || action === 'live' ? printCameraNotice(config, event.event_date) : null;
  const rawCover = config.heroPhotoPath;
  const coverQuery = useQuery({
    queryKey: ['print-studio-cover', rawCover],
    queryFn: async () => (await resolveSignedUrlsForPaths([rawCover]))[rawCover ?? ''] ?? '',
    enabled: Boolean(rawCover && !/^(?:https?:\/\/|\/)/.test(rawCover)),
  });
  const cover = rawCover && /^(?:https?:\/\/|\/)/.test(rawCover) ? rawCover : coverQuery.data ?? '';
  const art = useMemo<PrintArtwork>(() => ({
    name: config.honorees || event.title,
    monogram: config.monogram || '',
    date: config.eventDate && Number.isFinite(Date.parse(config.eventDate)) ? new Date(config.eventDate).toLocaleDateString('es-CO', { dateStyle: 'long', timeZone: config.timezone }) : '',
    category: categoryNames[category],
    title: effectiveTitle, note: effectiveNote, action: message.label + (selectedTable ? ` · Mesa ${selectedTable}` : ''),
    primary: darkInk(primary ?? config.theme.primaryColor),
    accent: accent ?? config.theme.accentColor,
    paper: paper ?? paleColor(config.theme.backgroundColor),
    heading: config.theme.fontHeading, body: config.theme.fontBody, cover,
  }), [config, event.title, category, effectiveTitle, effectiveNote, message, selectedTable, primary, accent, paper, cover]);
  const renderKey = useMemo(() => ({ art, target, design, catalog, format, cut }), [art, target, design, catalog, format, cut]);

  useEffect(() => {
    try {
      localStorage.setItem(preferencesKey, JSON.stringify({ purpose, designIndex, format, cut, title, note, primary, accent, paper }));
    } catch {
      // La sesión actual puede seguir preparando archivos sin almacenamiento local.
    }
  }, [preferencesKey, purpose, designIndex, format, cut, title, note, primary, accent, paper]);

  useEffect(() => {
    const { art, target, design, catalog, format, cut } = renderKey;
    let active = true;
    setRendered(null);
    setRenderError('');
    setFeedback('');
    void prepareArtwork(art, target).then((prepared) => {
      if (!active || !sheet.current || !piece.current) return;
      renderPrintCanvas(sheet.current, art, design, format, prepared, { cut });
      renderPrintCanvas(piece.current, art, design, format, prepared, { single: true });
      catalog.forEach((option, i) => {
        const canvas = thumbnails.current[i];
        if (canvas) renderPrintCanvas(canvas, art, option, 'a5', prepared, { thumbnail: true });
      });
      setRendered(renderKey);
    }).catch(() => { if (active) setRenderError('No se pudo preparar la vista previa.'); });
    return () => { active = false; };
  }, [renderKey]);

  const ready = Boolean(target && rendered === renderKey && !renderError && !busy);
  const fileName = `${event.slug}-${action}-${format}${mode === 'local' ? '-prueba' : ''}`;
  function reset() {
    setTitle(null); setNote(null); setPrimary(null); setPaper(null); setAccent(null); setDesignIndex(0); setCut(true);
    setFeedback('');
  }
  function verify() {
    const canvas = piece.current;
    if (!canvas || !target) return;
    const ctx = canvas.getContext('2d');
    const pixels = ctx?.getImageData(0, 0, canvas.width, canvas.height);
    const url = pixels && jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: 'dontInvert' })?.data;
    setFeedback(url === target ? 'QR leído correctamente. Coincide con el destino mostrado.' : 'No se pudo leer el QR de esta pieza.');
  }

  async function exportFile(output: 'png' | 'pdf' | 'kit') {
    if (!ready || !sheet.current || !origin) return;
    setBusy(true);
    setFeedback('');
    try {
      if (output === 'png') {
        downloadBlob(await exportPrintPng(sheet.current), `${fileName}.png`);
      } else if (output === 'pdf') {
        exportPrintPdf(sheet.current, format).save(`${fileName}.pdf`);
      } else {
        const zip = new JSZip();
        const lead: PrintPurpose = purposes.includes('social') ? 'social' : 'invitation';
        const items: { name: string; purpose: PrintPurpose; format: PrintFormat }[] = [
          { name: 'centros-de-mesa', purpose: lead, format: 'table_tent' },
          { name: 'bienvenida', purpose: 'invitation', format: 'welcome_poster' },
          { name: 'fotografias', purpose: 'camera', format: 'a5' },
          { name: 'juegos', purpose: 'play', format: 'a5' },
          { name: 'dedicatorias', purpose: 'messages', format: 'a5' },
          { name: 'pantalla', purpose: purposes.includes('live') ? 'live' : lead, format: 'digital_screen' },
          { name: 'historia-vertical', purpose: lead, format: 'story' },
        ];
        const canvas = document.createElement('canvas');
        for (const item of items.filter((entry) => purposes.includes(entry.purpose))) {
          const url = printableTarget(origin, event, item.purpose, item.name === 'centros-de-mesa' ? selectedTable : undefined);
          if (!url) continue;
          const copy = printPurposes[item.purpose];
          const itemArt = { ...art, title: item.purpose === action ? art.title : copy.title, note: item.purpose === action ? art.note : copy.note, action: copy.label };
          renderPrintCanvas(canvas, itemArt, design, item.format, await prepareArtwork(itemArt, url), { cut });
          if (item.format === 'digital_screen' || item.format === 'story') zip.file(`${item.name}.png`, await exportPrintPng(canvas));
          else zip.file(`${item.name}.pdf`, exportPrintPdf(canvas, item.format).output('arraybuffer'));
        }
        downloadBlob(await zip.generateAsync({ type: 'blob' }), `${event.slug}-kit-grafico${mode === 'local' ? '-prueba' : ''}.zip`);
      }
    } catch {
      setFeedback('No se pudo exportar el archivo. Vuelve a intentar la descarga.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5 text-[#342D27]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[#68574A]">{config.honorees || event.title}</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl">Aurevia — Estudio de material gráfico</h1>
        </div>
        <Link to={getEventDirectorReturnPath(event.id)} className={button}><ArrowLeft size={16} /> Studio</Link>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(290px,1fr)_minmax(0,1.65fr)]">
        <div className="space-y-4">
          <section className={panel}>
            <h2 className="font-serif text-xl font-semibold">Qué queremos comunicar</h2>
            <label className="block text-sm">Finalidad
              <select className={field} value={action} onChange={(e) => { setPurpose(e.target.value as PrintPurpose); setTitle(null); setNote(null); }}>
                {purposes.map((id) => <option key={id} value={id}>{printPurposes[id].label}</option>)}
              </select>
            </label>
            {event.enabled_modules.tables && tables.length > 0 && <label className="block text-sm">Identificar por mesa
              <select className={field} value={table} onChange={(e) => setTable(Number(e.target.value))}>
                <option value={0}>QR general</option>
                {tables.map((row) => <option key={row.id} value={row.table_number}>{row.table_name || `Mesa ${row.table_number}`}</option>)}
              </select>
            </label>}
          </section>
          <section className={panel}>
            <h2 className="font-serif text-xl font-semibold">Plantilla visual</h2>
            <div className="grid grid-cols-3 gap-2">
              {catalog.map((option, i) => <button type="button" key={option.name} aria-pressed={i === designIndex} onClick={() => setDesignIndex(i)} className="min-w-0 rounded-xl border border-[#E5D8C5] p-1.5 text-left text-xs font-semibold aria-pressed:border-[#B99A65] aria-pressed:bg-[#EDE2D2]">
                <canvas aria-hidden="true" ref={(el) => { thumbnails.current[i] = el; }} className="mb-1 block aspect-[5/7] w-full rounded-md bg-[#FAF7F2] object-contain" />
                {option.name}
              </button>)}
            </div>
          </section>
          <section className={panel}>
            <h2 className="font-serif text-xl font-semibold">Formato</h2>
            <select aria-label="Formato de exportación" value={format} className={field} onChange={(e) => setFormat(e.target.value as PrintFormat)}>
              {(Object.keys(printFormats) as PrintFormat[]).map((key) => <option key={key} value={key}>{printFormats[key].label}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} /> Mostrar líneas de corte</label>
          </section>
          <section className={panel}>
            <h2 className="font-serif text-xl font-semibold">Personalizar el mensaje</h2>
            <label className="block text-sm">Título<input className={field} maxLength={96} value={effectiveTitle} onChange={(e) => { setPurpose(action); setTitle(e.target.value); }} /></label>
            <label className="block text-sm">Texto de apoyo<textarea className={field} rows={2} maxLength={120} value={effectiveNote} onChange={(e) => { setPurpose(action); setNote(e.target.value); }} /></label>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2">Texto<input type="color" value={primary ?? art.primary} onChange={(e) => setPrimary(e.target.value)} /></label>
              <label className="flex items-center gap-2">Acento<input type="color" value={art.accent} onChange={(e) => setAccent(e.target.value)} /></label>
              <label className="flex items-center gap-2">Papel<input type="color" value={art.paper} onChange={(e) => setPaper(e.target.value)} /></label>
            </div>
            <button type="button" onClick={reset} className="min-h-10 text-sm font-semibold underline underline-offset-4">Restaurar diseño predeterminado</button>
          </section>
        </div>
        <section className={`${panel} min-w-0 self-start lg:sticky lg:top-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-semibold">Revisar y descargar</h2>
            <select aria-label="Modo de entrega" className="rounded-full border border-[#D9C8B3] bg-[#FAF7F2] px-3 py-2 text-sm" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
              <option value="commercial">Entrega comercial</option><option value="local">Prueba local</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <button type="button" className={button} aria-pressed={view === 'sheet'} onClick={() => setView('sheet')}>Hoja completa</button>
            <button type="button" className={button} aria-pressed={view === 'piece'} onClick={() => setView('piece')}>Pieza individual</button>
            <p className="text-xs text-[#68574A]">{printFormats[format].pixels.join(' × ')} px</p>
          </div>
          <div className="grid min-h-48 place-items-center rounded-2xl bg-[#F3EBE0] p-3 sm:p-5">
            <canvas ref={sheet} hidden={view !== 'sheet'} aria-label="Vista previa de la hoja" className="max-h-[550px] w-auto max-w-full shadow-md" />
            <canvas ref={piece} hidden={view !== 'piece'} aria-label="Vista previa de la pieza" className="max-h-[550px] w-auto max-w-full shadow-md" />
          </div>
          {mode === 'local' && <p className="text-sm text-[#68574A]">Modo local. Estos enlaces se pueden abrir desde un dispositivo con acceso a este servidor.</p>}
          {block && <p role="status" className="rounded-xl bg-[#EDE2D2] p-3 text-sm">{block}</p>}
          {cameraNotice && <p className="text-sm text-[#68574A]">{cameraNotice}</p>}
          {target && <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <p className="min-w-0 break-all font-mono text-[#68574A]">{target}</p>
            <a href={target} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold underline">Abrir destino <ExternalLink size={13} /></a>
          </div>}
          <div className="flex flex-wrap gap-2">
            <button disabled={!ready} type="button" className={button} onClick={verify}><ScanLine size={16} /> Probar QR</button>
            <button disabled={!ready} type="button" className={button} onClick={() => void exportFile('png')}><Download size={16} /> Descargar PNG</button>
            <button disabled={!ready} type="button" className={button} onClick={() => void exportFile('pdf')}>Descargar PDF</button>
            <button disabled={!ready} type="button" className={`${button} !border-[#B99A65] !bg-[#EDE2D2]`} onClick={() => void exportFile('kit')}><Package size={16} /> {busy ? 'Preparando…' : 'Descargar kit ZIP'}</button>
          </div>
          {(feedback || renderError) && <p role="status" className="text-sm">{renderError || feedback}</p>}
        </section>
      </div>
    </div>
  );
}

export function AdminPrintablesPage() {
  const { eventId = '' } = useParams<{ eventId: string }>();
  const eventQuery = useQuery({ queryKey: ['events', 'detail', eventId], queryFn: () => getEventById(eventId), enabled: Boolean(eventId) });
  const event = eventQuery.data;
  const tables = useQuery({ queryKey: ['event-tables', eventId], queryFn: () => getTablesBoardData(eventId), enabled: Boolean(event?.enabled_modules.tables) });
  const play = useQuery({
    queryKey: ['print-studio-play', event?.slug],
    queryFn: () => getPlaySettings(event!.slug),
    enabled: Boolean(event),
    retry: false,
  });
  return <AdminLayout>
    {event ? <PrintStudio key={event.id} event={event} playEnabled={Boolean(play.data?.enabled && play.data.ready)} tables={tables.data?.tables} />
      : <p role="status">{eventQuery.isLoading ? 'Cargando celebración…' : 'No se encontró una celebración accesible para esta sesión.'}</p>}
  </AdminLayout>;
}
