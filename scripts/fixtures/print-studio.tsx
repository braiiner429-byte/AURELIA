import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import jsQR from 'jsqr';
import JSZip from 'jszip';
import { PrintStudio } from '../../src/features/memories/pages/AdminPrintablesPage';
import { exportPrintPdf, exportPrintPng, prepareArtwork, renderPrintCanvas, type PrintArtwork } from '../../src/features/memories/printStudioCanvas';
import { availablePrintPurposes, commercialPrintBlock, commercialPrintOrigin, printDesigns, printFormats, printableTarget, type PrintFormat } from '../../src/features/memories/printStudioCatalog';
import { createDefaultInvitationConfig } from '../../src/types/template.types';
import type { EventRecord } from '../../src/types/event.types';
import { isPhotoLiveAvailable } from '../../src/features/photo-live/availability';
import '../../src/index.css';

const config = createDefaultInvitationConfig('luxury_classic', {
  honorees: 'Valeria & Alejandro',
  monogram: 'V & A',
  eventDate: '2027-06-16T16:00:00-05:00',
  templateCategory: 'wedding',
  heroPhotoPath: '/images/editorial/demo-wedding-cover.jpg',
});
config.social = {
  ...config.social!, enabled: true, cameraEnabled: true, galleryEnabled: true, dedicationsEnabled: true, liveProjectionEnabled: true,
};
config.sections = config.sections.map((section) => section.id === 'rsvp' ? { ...section, enabled: true } : section);
const event = {
  id: 'ece3c267-d85b-4cd8-a754-9858161e1412',
  slug: 'prueba-papeleria',
  title: 'Valeria & Alejandro',
  status: 'published',
  event_date: config.eventDate,
  draft_config: config,
  published_config: config,
  enabled_modules: { rsvp: true, tables: true, gallery: true, guestbook: true, big_screen: true, games: false },
} as unknown as EventRecord;

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const root = createRoot(document.getElementById('studio')!);
flushSync(() => root.render(
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter><PrintStudio event={event} playEnabled tables={[{ id: 'one', table_number: 1, table_name: 'Mesa de honor' }]} /></MemoryRouter>
  </QueryClientProvider>,
));
const mode = document.querySelector<HTMLSelectElement>('select[aria-label="Modo de entrega"]')!;
mode.value = 'local';
mode.dispatchEvent(new Event('change', { bubbles: true }));

const result = document.getElementById('result')!;
const canvas = document.createElement('canvas');
const art: PrintArtwork = {
  name: 'Valeria & Alejandro', monogram: 'V & A', date: '16 de junio de 2027',
  category: 'Boda', title: 'Esta historia también la escribes tú', note: 'Escanea, captura y comparte tus mejores momentos.',
  action: 'Aurevia Social', primary: '#342D27', accent: '#B99A65', paper: '#FAF7F2',
  heading: 'Georgia', body: 'Arial', cover: config.heroPhotoPath!,
};

function scan(x: number, y: number, width: number, height: number) {
  const data = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(x, y, width, height);
  return jsQR(data.data, data.width, data.height, { inversionAttempts: 'dontInvert' })?.data;
}

if (new URLSearchParams(location.search).has('test')) try {
  for (const value of ['http://localhost:5174', 'https://127.0.0.1', 'https://192.168.0.1', 'https://10.0.0.1', 'https://aurevia.local', 'https://user@aurevia.co', 'https://aurevia.co/admin']) {
    check(!commercialPrintOrigin(value), `Origen comercial bloqueado: ${value}`);
  }
  check(commercialPrintOrigin('https://aurevia.co/') === 'https://aurevia.co', 'El origen HTTPS explícito debería aceptarse.');
  check(commercialPrintBlock({ ...event, status: 'draft' }, 'https://aurevia.co'), 'Se esperaba advertencia de borrador.');
  check(commercialPrintBlock({ ...event, is_test_data: true }, 'https://aurevia.co'), 'Se esperaba bloqueo de pruebas.');
  check(commercialPrintBlock({ ...event, slug: 'boda-valeria-alejandro' }, 'https://aurevia.co'), 'Se esperaba bloqueo de demo.');
  check(availablePrintPurposes(event, config, true).length === 8, 'Deben existir ocho acciones para el evento completo.');
  check(availablePrintPurposes({ ...event, enabled_modules: { ...event.enabled_modules, gallery: false, guestbook: false, big_screen: false } }, config, false).join(',') === 'invitation,rsvp', 'Apareció un servicio no habilitado.');
  check(isPhotoLiveAvailable({ availability: 'during' }, '2027-06-16T23:00:00-05:00', 'America/Bogota', new Date('2027-06-16T05:05:00Z')), 'El horario debe usar el día colombiano.');
  check(!isPhotoLiveAvailable({ enabled: false }, null), 'La cámara deshabilitada debe permanecer cerrada.');
  check(!isPhotoLiveAvailable({ availability: 'after' }, '2027-06-16T21:00:00-05:00', 'America/Bogota', new Date('2027-06-17T03:00:00Z')), 'La cámara posterior no abre en el día de la celebración.');
  const target = printableTarget('https://aurevia.co', event, 'social', 1)!;
  const prepared = await prepareArtwork(art, target);
  check(prepared.photo, 'No cargó la portada de la invitación.');
  const fingerprints = new Set<string>();
  for (const designs of Object.values(printDesigns)) {
    for (const design of designs) {
      renderPrintCanvas(canvas, art, design, 'a5', prepared, { thumbnail: true });
      fingerprints.add(canvas.toDataURL());
    }
  }
  check(fingerprints.size === 18, 'Los 18 diseños deben generar composiciones distintas.');
  for (const [key, spec] of Object.entries(printFormats)) {
    const format = key as PrintFormat;
    renderPrintCanvas(canvas, art, printDesigns.wedding[0], format, prepared, { cut: true });
    check(canvas.width === spec.pixels[0] && canvas.height === spec.pixels[1], `Dimensiones de ${format}`);
    const width = Math.floor(canvas.width / spec.grid[0]);
    const height = Math.floor(canvas.height / spec.grid[1]);
    for (let row = 0; row < spec.grid[1]; row++) {
      for (let col = 0; col < spec.grid[0]; col++) {
        check(scan(col * width, row * height, width, height) === target, `QR de ${format}, pieza ${col + row * spec.grid[0] + 1}`);
      }
    }
    const png = await exportPrintPng(canvas);
    const bits = new DataView(await png.arrayBuffer());
    const densityAt = 20 + bits.getUint32(8);
    check(bits.getUint32(densityAt + 4) === 0x70485973 && bits.getUint32(densityAt + 8) === 11811, `Densidad PNG de ${format}`);
    const decoded = await createImageBitmap(png);
    check(decoded.width === canvas.width && decoded.height === canvas.height, `Tamaño del PNG exportado ${format}`);
    decoded.close();
    const pdf = exportPrintPdf(canvas, format);
    check(Math.abs(pdf.internal.pageSize.getWidth() - spec.mm[0]) < 0.01 && Math.abs(pdf.internal.pageSize.getHeight() - spec.mm[1]) < 0.01, `Tamaño físico de ${format}`);
    check(pdf.output('arraybuffer').byteLength > 2000, `PDF vacío: ${format}`);
  }
  const download = [...document.querySelectorAll('button')].find((element) => element.textContent?.includes('Descargar kit ZIP'));
  check(download, 'Falta la acción de exportar el kit.');
  for (let retry = 0; retry < 100 && download.disabled; retry++) await new Promise((resolve) => setTimeout(resolve, 50));
  check(!download.disabled, 'La exportación local debe habilitarse.');
  let zipBlob: Blob | undefined;
  const original = URL.createObjectURL;
  const anchorClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (!this.download) anchorClick.call(this);
  };
  URL.createObjectURL = (blob) => {
    if (blob.type === 'application/zip') zipBlob = blob;
    return original.call(URL, blob);
  };
  download.click();
  for (let retry = 0; retry < 200 && !zipBlob; retry++) await new Promise((resolve) => setTimeout(resolve, 50));
  URL.createObjectURL = original;
  HTMLAnchorElement.prototype.click = anchorClick;
  check(zipBlob, 'No se generó el kit ZIP.');
  const archive = await JSZip.loadAsync(await zipBlob.arrayBuffer());
  check(Object.keys(archive.files).length === 7 && Boolean(archive.files['juegos.pdf']), 'Contenido inesperado del kit.');
  result.textContent = 'OK: 18 diseños distintos, 7 formatos, QR decodificados, PNG a 300 DPI, PDF físicos, permisos y ZIP.';
} catch (error) {
  result.textContent = `ERROR: ${error instanceof Error ? error.message : 'desconocido'}`;
}
