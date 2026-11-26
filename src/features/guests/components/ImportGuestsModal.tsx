import { useState, type ChangeEvent } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  downloadImportTemplateCsv,
  parseGuestImportFile,
} from '@/features/guests/utils/excelCsv';
import type { ImportPreviewRow } from '@/types/rsvp.types';

interface ImportGuestsModalProps {
  existingNormalizedNames: Set<string>;
  isImporting: boolean;
  onClose: () => void;
  onConfirmImport: (rows: ImportPreviewRow[], markAsTest: boolean) => Promise<void>;
}

export function ImportGuestsModal({
  existingNormalizedNames,
  isImporting,
  onClose,
  onConfirmImport,
}: ImportGuestsModalProps) {
  const [previewRows, setPreviewRows] = useState<ImportPreviewRow[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [markAsTest, setMarkAsTest] = useState(false);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setParseError(null);
    try {
      const rows = await parseGuestImportFile(file, existingNormalizedNames);
      setPreviewRows(rows);
    } catch (err) {
      setPreviewRows(null);
      setParseError(err instanceof Error ? err.message : 'No se pudo procesar el archivo.');
    }
  }

  const validCount = previewRows?.filter((r) => !r.is_duplicate).length ?? 0;
  const dupCount = previewRows?.filter((r) => r.is_duplicate).length ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-sm">
      <Card className="my-8 w-full max-w-3xl p-6">
        <div className="mb-4 flex items-center justify-between border-b border-champagne/25 pb-3">
          <div className="flex items-center gap-2 text-emeraldDeep">
            <FileSpreadsheet className="h-5 w-5 text-champagne-dark" />
            <h3 className="font-serif text-2xl font-bold">Importar Invitados (CSV / XLSX)</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-graphite-muted hover:bg-ivory-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-champagne/35 bg-ivory-soft p-4">
          <div className="text-xs text-graphite-muted">
            <p className="font-semibold text-emeraldDeep">
              Columnas admitidas: <code className="font-mono">nombre</code>, <code className="font-mono">grupo</code>, <code className="font-mono">tipo</code>, <code className="font-mono">categoria</code>, <code className="font-mono">cupos</code>, <code className="font-mono">acompanantes</code>, <code className="font-mono">telefono</code>, <code className="font-mono">correo</code>.
            </p>
            <p className="mt-1">Se detectan automáticamente registros duplicados antes de guardar.</p>
          </div>
          <Button variant="outline" size="sm" onClick={downloadImportTemplateCsv}>
            <Download className="h-3.5 w-3.5" />
            Plantilla CSV
          </Button>
        </div>

        <div className="mb-5 flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-emeraldDeep px-4 py-2 text-xs font-bold uppercase tracking-wider text-ivory hover:bg-emeraldDeep-soft">
            <Upload className="h-3.5 w-3.5" />
            Seleccionar CSV o Excel (.xlsx)
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={(e) => void handleFileSelect(e)}
              className="hidden"
            />
          </label>

          <label className="flex items-center gap-2 text-xs text-amber-900">
            <input
              type="checkbox"
              checked={markAsTest}
              onChange={(e) => setMarkAsTest(e.target.checked)}
              className="h-4 w-4 accent-amber-700"
            />
            Marcar importados como <code className="font-mono">[TEST]</code>
          </label>
        </div>

        {parseError && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {parseError}
          </div>
        )}

        {previewRows && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge tone="emerald">
                <CheckCircle2 className="h-3 w-3" /> {validCount} válidos para importar
              </Badge>
              {dupCount > 0 && (
                <Badge tone="rose">
                  <AlertTriangle className="h-3 w-3" /> {dupCount} duplicados / omitidos
                </Badge>
              )}
            </div>

            <div className="max-h-64 overflow-auto rounded-xl border border-champagne/35">
              <table className="w-full text-left text-xs">
                <thead className="bg-ivory-muted text-[10px] uppercase tracking-wider text-emeraldDeep">
                  <tr>
                    <th className="px-3 py-2">Fila</th>
                    <th className="px-3 py-2">Titular</th>
                    <th className="px-3 py-2">Grupo</th>
                    <th className="px-3 py-2">Cupos</th>
                    <th className="px-3 py-2">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-champagne/20 bg-white">
                  {previewRows.map((row) => (
                    <tr key={row.rowIndex} className={row.is_duplicate ? 'bg-red-50/60' : ''}>
                      <td className="px-3 py-2 font-mono text-[11px]">{row.rowIndex}</td>
                      <td className="px-3 py-2 font-semibold">{row.primary_guest_name}</td>
                      <td className="px-3 py-2">{row.group_name}</td>
                      <td className="px-3 py-2">{row.authorized_quota}</td>
                      <td className="px-3 py-2">
                        {row.is_duplicate ? (
                          <span className="font-semibold text-red-700">{row.duplicate_reason}</span>
                        ) : (
                          <span className="font-semibold text-emerald-700">Listo</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={validCount === 0}
                isLoading={isImporting}
                onClick={() => void onConfirmImport(previewRows, markAsTest)}
              >
                Importar {validCount} Válidos
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
