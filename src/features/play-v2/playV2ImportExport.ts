/**
 * Importación Masiva y Plantillas Descargables — Aurevia Play V2 (Fase 3 — Sección 14)
 * Reutiliza la biblioteca `xlsx` instalada en el proyecto (mismo motor que `excelCsv.ts`).
 * Soporta archivos .csv, .xlsx y texto pegado separado por `|`, `;` o tabulador.
 */
import * as XLSX from 'xlsx';
import type { PlayV2DilemmaItem, PlayV2TriviaQuestion } from './types';

export type ImportRowStatus = 'valid' | 'pending_answer' | 'incomplete' | 'duplicate' | 'invalid_answer';

export interface ParsedTriviaImportRow {
  rowNumber: number;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  correctConfirmed: boolean;
  rawAnswer: string;
  status: ImportRowStatus;
  reason?: string;
}

export interface ParsedDilemmaImportRow {
  rowNumber: number;
  prompt: string;
  optionALabel: string;
  optionBLabel: string;
  officialIndex: 0 | 1;
  officialConfirmed: boolean;
  rawAnswer: string;
  explanation: string;
  status: ImportRowStatus;
  reason?: string;
}

function normalizePrompt(s: string): string {
  return s.trim().replace(/\s+/g, ' ').toLowerCase();
}

function resolveTriviaAnswerToken(
  raw: string,
  options: [string, string, string, string],
): { index: 0 | 1 | 2 | 3; confirmed: boolean; invalid: boolean } {
  const clean = raw.trim();
  if (!clean) return { index: 0, confirmed: false, invalid: false };
  const upper = clean.toUpperCase();
  if (upper === 'A' || upper === '1') return { index: 0, confirmed: true, invalid: false };
  if (upper === 'B' || upper === '2') return { index: 1, confirmed: true, invalid: false };
  if (upper === 'C' || upper === '3') return { index: 2, confirmed: true, invalid: false };
  if (upper === 'D' || upper === '4') return { index: 3, confirmed: true, invalid: false };

  const matchIdx = options.findIndex(
    (opt) => opt.trim().toLowerCase() === clean.toLowerCase(),
  );
  if (matchIdx >= 0 && matchIdx <= 3) {
    return { index: matchIdx as 0 | 1 | 2 | 3, confirmed: true, invalid: false };
  }
  return { index: 0, confirmed: false, invalid: true };
}

function resolveDilemmaAnswerToken(
  raw: string,
  optionA: string,
  optionB: string,
): { index: 0 | 1; confirmed: boolean; invalid: boolean } {
  const clean = raw.trim();
  if (!clean) return { index: 0, confirmed: false, invalid: false };
  const upper = clean.toUpperCase();
  if (upper === 'A' || upper === '1' || upper === 'OPCION A' || upper === 'OPCIÓN A') {
    return { index: 0, confirmed: true, invalid: false };
  }
  if (upper === 'B' || upper === '2' || upper === 'OPCION B' || upper === 'OPCIÓN B') {
    return { index: 1, confirmed: true, invalid: false };
  }
  if (optionA.trim() && clean.toLowerCase() === optionA.trim().toLowerCase()) {
    return { index: 0, confirmed: true, invalid: false };
  }
  if (optionB.trim() && clean.toLowerCase() === optionB.trim().toLowerCase()) {
    return { index: 1, confirmed: true, invalid: false };
  }
  return { index: 0, confirmed: false, invalid: true };
}

function classifyTriviaRow(
  rowNumber: number,
  prompt: string,
  options: [string, string, string, string],
  rawAnswer: string,
  existingPrompts: Set<string>,
  seenPrompts: Set<string>,
): ParsedTriviaImportRow {
  const cleanPrompt = prompt.trim();
  const cleanOpts = options.map((o) => o.trim()) as [string, string, string, string];
  const ans = resolveTriviaAnswerToken(rawAnswer, cleanOpts);

  if (cleanPrompt.length < 4 || cleanOpts.some((o) => o.length === 0)) {
    return {
      rowNumber,
      prompt: cleanPrompt,
      options: cleanOpts,
      correctIndex: ans.index,
      correctConfirmed: false,
      rawAnswer,
      status: 'incomplete',
      reason: 'Falta la pregunta o alguna de las cuatro opciones (A, B, C, D).',
    };
  }

  const normOpts = cleanOpts.map((o) => o.toLowerCase());
  if (new Set(normOpts).size !== 4) {
    return {
      rowNumber,
      prompt: cleanPrompt,
      options: cleanOpts,
      correctIndex: ans.index,
      correctConfirmed: false,
      rawAnswer,
      status: 'incomplete',
      reason: 'Contiene opciones repetidas dentro de la misma pregunta.',
    };
  }

  const normP = normalizePrompt(cleanPrompt);
  if (existingPrompts.has(normP) || seenPrompts.has(normP)) {
    return {
      rowNumber,
      prompt: cleanPrompt,
      options: cleanOpts,
      correctIndex: ans.index,
      correctConfirmed: ans.confirmed,
      rawAnswer,
      status: 'duplicate',
      reason: existingPrompts.has(normP)
        ? 'Ya existe en las preguntas del evento.'
        : 'Duplicada dentro de esta importación.',
    };
  }
  seenPrompts.add(normP);

  if (ans.invalid) {
    return {
      rowNumber,
      prompt: cleanPrompt,
      options: cleanOpts,
      correctIndex: 0,
      correctConfirmed: false,
      rawAnswer,
      status: 'invalid_answer',
      reason: `Respuesta "${rawAnswer}" no coincide con A, B, C, D ni con ninguna opción.`,
    };
  }

  if (!ans.confirmed) {
    return {
      rowNumber,
      prompt: cleanPrompt,
      options: cleanOpts,
      correctIndex: 0,
      correctConfirmed: false,
      rawAnswer,
      status: 'pending_answer',
      reason: 'Se importará pendiente de seleccionar la respuesta oficial.',
    };
  }

  return {
    rowNumber,
    prompt: cleanPrompt,
    options: cleanOpts,
    correctIndex: ans.index,
    correctConfirmed: true,
    rawAnswer,
    status: 'valid',
  };
}

function classifyDilemmaRow(
  rowNumber: number,
  prompt: string,
  optA: string,
  optB: string,
  rawAnswer: string,
  explanation: string,
  existingPrompts: Set<string>,
  seenPrompts: Set<string>,
): ParsedDilemmaImportRow {
  const cleanPrompt = prompt.trim();
  const cleanA = optA.trim();
  const cleanB = optB.trim();
  const ans = resolveDilemmaAnswerToken(rawAnswer, cleanA, cleanB);

  if (cleanPrompt.length < 4 || !cleanA || !cleanB) {
    return {
      rowNumber,
      prompt: cleanPrompt,
      optionALabel: cleanA,
      optionBLabel: cleanB,
      officialIndex: ans.index,
      officialConfirmed: false,
      rawAnswer,
      explanation: explanation.trim(),
      status: 'incomplete',
      reason: 'Falta la pregunta o alguna de las dos opciones.',
    };
  }

  if (cleanA.toLowerCase() === cleanB.toLowerCase()) {
    return {
      rowNumber,
      prompt: cleanPrompt,
      optionALabel: cleanA,
      optionBLabel: cleanB,
      officialIndex: ans.index,
      officialConfirmed: false,
      rawAnswer,
      explanation: explanation.trim(),
      status: 'incomplete',
      reason: 'La opción A y la opción B son idénticas.',
    };
  }

  const normP = normalizePrompt(cleanPrompt);
  if (existingPrompts.has(normP) || seenPrompts.has(normP)) {
    return {
      rowNumber,
      prompt: cleanPrompt,
      optionALabel: cleanA,
      optionBLabel: cleanB,
      officialIndex: ans.index,
      officialConfirmed: ans.confirmed,
      rawAnswer,
      explanation: explanation.trim(),
      status: 'duplicate',
      reason: existingPrompts.has(normP)
        ? 'Ya existe en los dilemas del evento.'
        : 'Duplicado dentro de esta importación.',
    };
  }
  seenPrompts.add(normP);

  if (ans.invalid) {
    return {
      rowNumber,
      prompt: cleanPrompt,
      optionALabel: cleanA,
      optionBLabel: cleanB,
      officialIndex: 0,
      officialConfirmed: false,
      rawAnswer,
      explanation: explanation.trim(),
      status: 'invalid_answer',
      reason: `Respuesta "${rawAnswer}" no coincide con A, B ni con los textos de las opciones.`,
    };
  }

  return {
    rowNumber,
    prompt: cleanPrompt,
    optionALabel: cleanA,
    optionBLabel: cleanB,
    officialIndex: ans.index,
    officialConfirmed: ans.confirmed,
    rawAnswer,
    explanation: explanation.trim(),
    status: ans.confirmed ? 'valid' : 'pending_answer',
    reason: ans.confirmed ? undefined : 'Se importará pendiente de seleccionar respuesta oficial.',
  };
}

export function parseTriviaFromText(
  text: string,
  existingQuestions: PlayV2TriviaQuestion[],
): ParsedTriviaImportRow[] {
  const existingSet = new Set(existingQuestions.map((q) => normalizePrompt(q.prompt)));
  const seenSet = new Set<string>();
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines
    .filter((line, idx) => {
      if (idx === 0 && line.toLowerCase().startsWith('pregunta')) return false;
      return true;
    })
    .map((line, idx) => {
      const sep = line.includes('|') ? '|' : line.includes('\t') ? '\t' : ';';
      const parts = line.split(sep).map((p) => p.trim());
      return classifyTriviaRow(
        idx + 1,
        parts[0] ?? '',
        [parts[1] ?? '', parts[2] ?? '', parts[3] ?? '', parts[4] ?? ''],
        parts[5] ?? '',
        existingSet,
        seenSet,
      );
    });
}

export function parseDilemmasFromText(
  text: string,
  existingItems: PlayV2DilemmaItem[],
): ParsedDilemmaImportRow[] {
  const existingSet = new Set(existingItems.map((d) => normalizePrompt(d.prompt)));
  const seenSet = new Set<string>();
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines
    .filter((line, idx) => {
      if (idx === 0 && line.toLowerCase().startsWith('pregunta')) return false;
      return true;
    })
    .map((line, idx) => {
      const sep = line.includes('|') ? '|' : line.includes('\t') ? '\t' : ';';
      const parts = line.split(sep).map((p) => p.trim());
      return classifyDilemmaRow(
        idx + 1,
        parts[0] ?? '',
        parts[1] ?? '',
        parts[2] ?? '',
        parts[3] ?? '',
        parts[4] ?? '',
        existingSet,
        seenSet,
      );
    });
}

export async function parseTriviaFromFile(
  file: File,
  existingQuestions: PlayV2TriviaQuestion[],
): Promise<ParsedTriviaImportRow[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) throw new Error('El archivo no contiene hojas válidas.');
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], {
    header: 1,
    defval: '',
  });
  const existingSet = new Set(existingQuestions.map((q) => normalizePrompt(q.prompt)));
  const seenSet = new Set<string>();

  const dataRows = matrix.filter((r, idx) => {
    const first = String(r?.[0] ?? '').trim().toLowerCase();
    if (!first && !String(r?.[1] ?? '').trim()) return false;
    if (idx === 0 && first.startsWith('pregunta')) return false;
    return true;
  });

  return dataRows.map((r, idx) =>
    classifyTriviaRow(
      idx + 2,
      String(r[0] ?? ''),
      [String(r[1] ?? ''), String(r[2] ?? ''), String(r[3] ?? ''), String(r[4] ?? '')],
      String(r[5] ?? ''),
      existingSet,
      seenSet,
    ),
  );
}

export async function parseDilemmasFromFile(
  file: File,
  existingItems: PlayV2DilemmaItem[],
): Promise<ParsedDilemmaImportRow[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) throw new Error('El archivo no contiene hojas válidas.');
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], {
    header: 1,
    defval: '',
  });
  const existingSet = new Set(existingItems.map((d) => normalizePrompt(d.prompt)));
  const seenSet = new Set<string>();

  const dataRows = matrix.filter((r, idx) => {
    const first = String(r?.[0] ?? '').trim().toLowerCase();
    if (!first && !String(r?.[1] ?? '').trim()) return false;
    if (idx === 0 && first.startsWith('pregunta')) return false;
    return true;
  });

  return dataRows.map((r, idx) =>
    classifyDilemmaRow(
      idx + 2,
      String(r[0] ?? ''),
      String(r[1] ?? ''),
      String(r[2] ?? ''),
      String(r[3] ?? ''),
      String(r[4] ?? ''),
      existingSet,
      seenSet,
    ),
  );
}

export function downloadPlayImportTemplate(
  kind: 'trivia' | 'dilemma',
  format: 'csv' | 'xlsx',
): void {
  const data =
    kind === 'trivia'
      ? [
          {
            Pregunta: '¿Dónde se conocieron Valeria y Alejandro?',
            'Opción A': 'En la universidad',
            'Opción B': 'En una fiesta',
            'Opción C': 'En el trabajo',
            'Opción D': 'Durante un viaje',
            'Respuesta correcta': 'A',
          },
          {
            Pregunta: '¿Cuál fue su primer viaje juntos?',
            'Opción A': 'Cartagena',
            'Opción B': 'Santa Marta',
            'Opción C': 'Medellín',
            'Opción D': 'Villa de Leyva',
            'Respuesta correcta': '',
          },
        ]
      : [
          {
            Pregunta: '¿Quién es más romántico?',
            'Opción A': 'Valeria',
            'Opción B': 'Alejandro',
            'Respuesta correcta': 'B',
            Explicación: 'Siempre prepara las sorpresas de aniversario.',
          },
          {
            Pregunta: '¿Quién tarda más en arreglarse?',
            'Opción A': 'Valeria',
            'Opción B': 'Alejandro',
            'Respuesta correcta': '',
            Explicación: '',
          },
        ];

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, kind === 'trivia' ? 'Trivia' : 'GranDilema');

  const filename = `plantilla-aurevia-${kind}`;
  if (format === 'csv') {
    const csv = XLSX.utils.sheet_to_csv(ws, { FS: '|' });
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  } else {
    XLSX.writeFile(wb, `${filename}.xlsx`);
  }
}
