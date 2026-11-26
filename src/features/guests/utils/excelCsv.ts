import * as XLSX from 'xlsx';
import type { GroupType, ImportPreviewRow } from '@/types/rsvp.types';

function normalizeName(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

function normalizeGroupType(raw: unknown): GroupType {
  const val = String(raw ?? '').trim().toLowerCase();
  if (val === 'individual' || val === 'vip' || val === 'group' || val === 'family') {
    return val;
  }
  if (val.includes('indiv')) return 'individual';
  if (val.includes('vip')) return 'vip';
  if (val.includes('grup')) return 'group';
  return 'family';
}

export async function parseGuestImportFile(
  file: File,
  existingNormalizedNames: Set<string>,
): Promise<ImportPreviewRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) {
    throw new Error('El archivo no contiene hojas válidas.');
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[firstSheet], {
    defval: '',
  });

  if (rows.length === 0) {
    throw new Error('El archivo no contiene filas de datos.');
  }

  const seenInFile = new Set<string>();
  const parsed: ImportPreviewRow[] = [];

  rows.forEach((raw, idx) => {
    const pick = (keys: string[]): string => {
      for (const k of keys) {
        const matchKey = Object.keys(raw).find(
          (rk) => rk.trim().toLowerCase() === k.toLowerCase(),
        );
        if (matchKey && String(raw[matchKey]).trim() !== '') {
          return String(raw[matchKey]).trim();
        }
      }
      return '';
    };

    const primaryName = pick(['nombre', 'invitado', 'nombre_completo', 'full_name', 'titular', 'name']);
    const groupName = pick(['grupo', 'familia', 'group_name', 'group']) || primaryName;
    const quotaRaw = Number(pick(['cupos', 'quota', 'authorized_quota', 'puestos']) || '1');
    const authorizedQuota = Number.isFinite(quotaRaw) && quotaRaw >= 1 ? Math.min(25, Math.round(quotaRaw)) : 1;
    const categoryLabel = pick(['categoria', 'category', 'category_label', 'etiqueta']) || 'General';
    const groupType = normalizeGroupType(pick(['tipo', 'group_type', 'type']));
    const phone = pick(['telefono', 'teléfono', 'phone', 'celular', 'whatsapp']);
    const email = pick(['correo', 'email', 'mail']);
    const companionsRaw = pick(['acompanantes', 'acompañantes', 'companions', 'miembros']);
    const companions = companionsRaw
      ? companionsRaw
          .split(/[;|,]/)
          .map((c) => c.trim())
          .filter((c) => c.length >= 2)
      : [];

    if (primaryName.length < 2) {
      parsed.push({
        rowIndex: idx + 2,
        group_name: groupName || '(Vacío)',
        primary_guest_name: primaryName || '(Sin nombre)',
        companions,
        authorized_quota: authorizedQuota,
        group_type: groupType,
        category_label: categoryLabel,
        contact_phone: phone,
        contact_email: email,
        is_duplicate: true,
        duplicate_reason: 'Nombre demasiado corto o vacío',
      });
      return;
    }

    const norm = normalizeName(primaryName);
    let isDup = false;
    let dupReason: string | null = null;

    if (existingNormalizedNames.has(norm)) {
      isDup = true;
      dupReason = 'Ya existe en este evento';
    } else if (seenInFile.has(norm)) {
      isDup = true;
      dupReason = 'Repetido dentro del archivo';
    } else {
      seenInFile.add(norm);
    }

    parsed.push({
      rowIndex: idx + 2,
      group_name: groupName,
      primary_guest_name: primaryName,
      companions,
      authorized_quota: Math.max(authorizedQuota, 1 + companions.length),
      group_type: groupType,
      category_label: categoryLabel,
      contact_phone: phone,
      contact_email: email,
      is_duplicate: isDup,
      duplicate_reason: dupReason,
    });
  });

  return parsed;
}

export type GuestExportRow = {
  Grupo: string;
  Tipo: string;
  Categoria: string;
  Cupos_Autorizados: number;
  Invitado: string;
  Rol: string;
  Menor_Edad: string;
  Estado_Asistencia: string;
  Restricciones_Alimentarias: string;
  Telefono: string;
  Correo: string;
  Mesa_Asignada: string;
  CheckIn: string;
  Enlace_Personalizado: string;
};

export function exportGuestsToFile(
  rows: GuestExportRow[],
  filenameBase: string,
  format: 'csv' | 'xlsx',
): void {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Invitados');

  if (format === 'csv') {
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filenameBase}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  } else {
    XLSX.writeFile(workbook, `${filenameBase}.xlsx`);
  }
}

export function downloadImportTemplateCsv(): void {
  const sample = [
    {
      nombre: '[TEST] Sofía Restrepo',
      grupo: '[TEST] Familia Restrepo',
      tipo: 'family',
      categoria: 'Familia Novia',
      cupos: 3,
      acompanantes: 'Carlos Restrepo; Lucía Restrepo',
      telefono: '3001112233',
      correo: 'sofia.test@ejemplo.com',
    },
    {
      nombre: '[TEST] Andrés Gómez',
      grupo: '[TEST] Andrés Gómez',
      tipo: 'individual',
      categoria: 'Amigos',
      cupos: 1,
      acompanantes: '',
      telefono: '3004445566',
      correo: '',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sample);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'plantilla_importacion_aurevia.csv';
  a.click();
  URL.revokeObjectURL(url);
}
