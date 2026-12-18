import { useMemo, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Filter,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { CelebrationCategoryId } from '@/features/demo/experiencesCatalog';
import {
  downloadPlayImportTemplate,
  parseDilemmasFromFile,
  parseDilemmasFromText,
  parseTriviaFromFile,
  parseTriviaFromText,
  type ParsedDilemmaImportRow,
  type ParsedTriviaImportRow,
} from '../../playV2ImportExport';
import {
  BUILTIN_DILEMMA_BANK,
  BUILTIN_TRIVIA_BANK,
  instantiateDilemmaFromBank,
  instantiateTriviaFromBank,
  loadCustomDilemmaBank,
  loadCustomTriviaBank,
  QUESTION_BANK_THEME_LABELS,
  saveCustomDilemmaToBank,
  saveCustomTriviaToBank,
  type BankDilemmaTemplate,
  type BankTriviaTemplate,
  type QuestionBankTheme,
} from '../../questionBank';
import type { PlayV2Config, PlayV2DilemmaItem, PlayV2TriviaQuestion } from '../../types';

const CATEGORY_LABELS: Record<CelebrationCategoryId, string> = {
  wedding: 'Bodas',
  quinceanera: 'XV Años',
  birthday: 'Cumpleaños',
  baby_shower: 'Baby Shower',
  graduation: 'Graduaciones',
  corporate: 'Corporativos',
};

export interface PlayEditorBankAndImportProps {
  mode: 'studio' | 'client';
  defaultKind?: 'trivia' | 'dilemma';
  defaultSubView?: 'bank' | 'import';
  defaultCategory?: CelebrationCategoryId;
  playConfig: PlayV2Config;
  isCompetitiveLocked: boolean;
  onUpdatePlay: (patch: Partial<PlayV2Config>) => void;
  onImportedGoToEditor?: (kind: 'trivia' | 'dilemma') => void;
}

export function PlayEditorBankAndImport({
  mode,
  defaultKind = 'trivia',
  defaultSubView = 'bank',
  defaultCategory = 'wedding',
  playConfig,
  isCompetitiveLocked,
  onUpdatePlay,
  onImportedGoToEditor,
}: PlayEditorBankAndImportProps) {
  const isClient = mode === 'client';

  const [subView, setSubView] = useState<'bank' | 'import'>(defaultSubView);
  const [kind, setKind] = useState<'trivia' | 'dilemma'>(defaultKind);
  const [categoryFilter, setCategoryFilter] = useState<CelebrationCategoryId | 'all'>(
    defaultCategory,
  );
  const [themeFilter, setThemeFilter] = useState<QuestionBankTheme | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBankIds, setSelectedBankIds] = useState<string[]>([]);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Banco personalizado reutilizable en localStorage
  const [customTrivia, setCustomTrivia] = useState<BankTriviaTemplate[]>(() =>
    loadCustomTriviaBank(),
  );
  const [customDilemma, setCustomDilemma] = useState<BankDilemmaTemplate[]>(() =>
    loadCustomDilemmaBank(),
  );
  const [showCreateCustom, setShowCreateCustom] = useState(false);
  const [newPrompt, setNewPrompt] = useState('');
  const [newCategory, setNewCategory] = useState<CelebrationCategoryId>(defaultCategory);
  const [newTheme, setNewTheme] = useState<QuestionBankTheme>('historia');
  const [newOptA, setNewOptA] = useState('');
  const [newOptB, setNewOptB] = useState('');
  const [newOptC, setNewOptC] = useState('');
  const [newOptD, setNewOptD] = useState('');

  // Estados de Importación Masiva (Sección 14)
  const [pasteText, setPasteText] = useState('');
  const [parsedTriviaRows, setParsedTriviaRows] = useState<ParsedTriviaImportRow[]>([]);
  const [parsedDilemmaRows, setParsedDilemmaRows] = useState<ParsedDilemmaImportRow[]>([]);
  const [importError, setImportError] = useState<string | null>(null);

  const existingTriviaPrompts = useMemo(
    () =>
      new Set(
        playConfig.trivia.questions.map((q) => q.prompt.trim().toLowerCase()),
      ),
    [playConfig.trivia.questions],
  );

  const existingDilemmaPrompts = useMemo(
    () =>
      new Set(
        playConfig.dilemma.items.map((d) => d.prompt.trim().toLowerCase()),
      ),
    [playConfig.dilemma.items],
  );

  const filteredTriviaBank = useMemo(() => {
    const all = [...customTrivia, ...BUILTIN_TRIVIA_BANK];
    return all.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (themeFilter !== 'all' && item.theme !== themeFilter) return false;
      if (
        searchQuery.trim() &&
        !item.prompt.toLowerCase().includes(searchQuery.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, customTrivia, searchQuery, themeFilter]);

  const filteredDilemmaBank = useMemo(() => {
    const all = [...customDilemma, ...BUILTIN_DILEMMA_BANK];
    return all.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (themeFilter !== 'all' && item.theme !== themeFilter) return false;
      if (
        searchQuery.trim() &&
        !item.prompt.toLowerCase().includes(searchQuery.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, customDilemma, searchQuery, themeFilter]);

  const toggleSelectBankItem = (id: string) => {
    setSelectedBankIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleImportSelectedFromBank = () => {
    if (isCompetitiveLocked || selectedBankIds.length === 0) return;

    if (kind === 'trivia') {
      const all = [...customTrivia, ...BUILTIN_TRIVIA_BANK];
      const chosen = all.filter(
        (b) =>
          selectedBankIds.includes(b.id) &&
          !existingTriviaPrompts.has(b.prompt.trim().toLowerCase()),
      );
      if (chosen.length === 0) {
        setFeedbackBanner('Las preguntas seleccionadas ya están incluidas en este evento.');
        return;
      }
      const created = chosen.map(instantiateTriviaFromBank);
      onUpdatePlay({
        trivia: {
          ...playConfig.trivia,
          questions: [...playConfig.trivia.questions, ...created],
        },
      });
      setSelectedBankIds([]);
      setFeedbackBanner(
        `Se agregaron ${created.length} pregunta(s) en estado pendiente. Personaliza sus opciones y marca la respuesta oficial.`,
      );
      onImportedGoToEditor?.('trivia');
    } else {
      const all = [...customDilemma, ...BUILTIN_DILEMMA_BANK];
      const chosen = all.filter(
        (b) =>
          selectedBankIds.includes(b.id) &&
          !existingDilemmaPrompts.has(b.prompt.trim().toLowerCase()),
      );
      if (chosen.length === 0) {
        setFeedbackBanner('Los dilemas seleccionados ya están incluidos en este evento.');
        return;
      }
      const created = chosen.map(instantiateDilemmaFromBank);
      onUpdatePlay({
        dilemma: {
          ...playConfig.dilemma,
          items: [...playConfig.dilemma.items, ...created],
        },
      });
      setSelectedBankIds([]);
      setFeedbackBanner(
        `Se agregaron ${created.length} dilema(s) en estado pendiente. Confirma la respuesta oficial de cada uno.`,
      );
      onImportedGoToEditor?.('dilemma');
    }
  };

  const handleCreateCustomBankQuestion = () => {
    if (newPrompt.trim().length < 5) return;
    if (kind === 'trivia') {
      saveCustomTriviaToBank({
        category: newCategory,
        theme: newTheme,
        prompt: newPrompt.trim(),
        suggestedOptionsPlaceholder: [
          newOptA.trim() || 'Opción A',
          newOptB.trim() || 'Opción B',
          newOptC.trim() || 'Opción C',
          newOptD.trim() || 'Opción D',
        ],
      });
      setCustomTrivia(loadCustomTriviaBank());
    } else {
      saveCustomDilemmaToBank({
        category: newCategory,
        theme: newTheme,
        prompt: newPrompt.trim(),
        suggestedOptionA: newOptA.trim() || 'Opción A',
        suggestedOptionB: newOptB.trim() || 'Opción B',
      });
      setCustomDilemma(loadCustomDilemmaBank());
    }
    setNewPrompt('');
    setNewOptA('');
    setNewOptB('');
    setNewOptC('');
    setNewOptD('');
    setShowCreateCustom(false);
    setFeedbackBanner('Pregunta guardada en tu banco reutilizable de Aurevia.');
  };

  // ── Procesamiento de Importación Masiva (Sección 14) ───────────────────────
  const handleAnalyzePaste = () => {
    setImportError(null);
    if (!pasteText.trim()) {
      setImportError('Pega al menos una línea con el formato indicado antes de validar.');
      return;
    }
    if (kind === 'trivia') {
      setParsedTriviaRows(parseTriviaFromText(pasteText, playConfig.trivia.questions));
    } else {
      setParsedDilemmaRows(parseDilemmasFromText(pasteText, playConfig.dilemma.items));
    }
  };

  const handleFileImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    try {
      if (kind === 'trivia') {
        const rows = await parseTriviaFromFile(file, playConfig.trivia.questions);
        setParsedTriviaRows(rows);
      } else {
        const rows = await parseDilemmasFromFile(file, playConfig.dilemma.items);
        setParsedDilemmaRows(rows);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Error leyendo el archivo.');
    }
  };

  const handleConfirmMassImport = () => {
    if (isCompetitiveLocked) return;
    if (kind === 'trivia') {
      const importable = parsedTriviaRows.filter(
        (r) => r.status === 'valid' || r.status === 'pending_answer',
      );
      if (importable.length === 0) {
        setImportError('No hay filas válidas para importar. Corrige las filas con errores.');
        return;
      }
      const created: PlayV2TriviaQuestion[] = importable.map((r, i) => ({
        id: `tr-imp-${Date.now()}-${i}`,
        prompt: r.prompt,
        options: r.options,
        correctIndex: r.correctIndex,
        correctConfirmed: r.correctConfirmed,
      }));
      onUpdatePlay({
        trivia: {
          ...playConfig.trivia,
          questions: [...playConfig.trivia.questions, ...created],
        },
      });
      setParsedTriviaRows([]);
      setPasteText('');
      setFeedbackBanner(
        `Importación completada: ${created.length} pregunta(s) añadidas al evento.`,
      );
      onImportedGoToEditor?.('trivia');
    } else {
      const importable = parsedDilemmaRows.filter(
        (r) => r.status === 'valid' || r.status === 'pending_answer',
      );
      if (importable.length === 0) {
        setImportError('No hay dilemas válidos para importar. Corrige las filas marcadas.');
        return;
      }
      const created: PlayV2DilemmaItem[] = importable.map((r, i) => ({
        id: `dl-imp-${Date.now()}-${i}`,
        prompt: r.prompt,
        optionALabel: r.optionALabel,
        optionBLabel: r.optionBLabel,
        officialIndex: r.officialIndex,
        officialConfirmed: r.officialConfirmed,
        explanation: r.explanation || undefined,
      }));
      onUpdatePlay({
        dilemma: {
          ...playConfig.dilemma,
          items: [...playConfig.dilemma.items, ...created],
        },
      });
      setParsedDilemmaRows([]);
      setPasteText('');
      setFeedbackBanner(
        `Importación completada: ${created.length} dilema(s) añadidos al evento.`,
      );
      onImportedGoToEditor?.('dilemma');
    }
  };

  return (
    <div className="space-y-5">
      {/* Selector superior: Banco vs Importación Masiva */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-champagne/25 pb-3.5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
            {isClient ? 'Ideas para inspirarte' : 'Fase 3 · Banco Reutilizable e Importación Masiva'}
          </p>
          <h3 className="font-serif text-2xl font-semibold text-emeraldDeep">
            {subView === 'bank' ? 'Banco de preguntas por celebración' : 'Importación masiva con validación'}
          </h3>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="flex rounded-full border border-champagne/40 bg-ivory-soft p-0.5">
            <button
              type="button"
              onClick={() => {
                setKind('trivia');
                setSelectedBankIds([]);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                kind === 'trivia' ? 'bg-emeraldDeep text-ivory' : 'text-graphite-muted'
              }`}
            >
              Trivia (4 opciones)
            </button>
            <button
              type="button"
              onClick={() => {
                setKind('dilemma');
                setSelectedBankIds([]);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                kind === 'dilemma' ? 'bg-emeraldDeep text-ivory' : 'text-graphite-muted'
              }`}
            >
              El gran dilema (2 opciones)
            </button>
          </div>

          <div className="flex rounded-full border border-champagne/40 bg-ivory-soft p-0.5">
            <button
              type="button"
              onClick={() => setSubView('bank')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                subView === 'bank' ? 'bg-champagne text-stone-950' : 'text-graphite-muted'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Banco
            </button>
            <button
              type="button"
              onClick={() => setSubView('import')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                subView === 'import' ? 'bg-champagne text-stone-950' : 'text-graphite-muted'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Importar CSV / Excel
            </button>
          </div>
        </div>
      </div>

      {feedbackBanner && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          {feedbackBanner}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
       * VISTA 1: BANCO DE PREGUNTAS REUTILIZABLE (SECCIÓN 13)
       * ═══════════════════════════════════════════════════════════════════════ */}
      {subView === 'bank' && (
        <div className="space-y-4">
          {/* Filtros de búsqueda, celebración y temática */}
          <div className="grid gap-3 rounded-2xl border border-champagne/35 bg-ivory-soft p-4 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-graphite-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar pregunta o palabra clave…"
                className="w-full rounded-xl border border-champagne/40 bg-white py-2.5 pl-9 pr-3 text-xs outline-none focus:border-emeraldDeep"
              />
            </div>

            <div className="md:col-span-4">
              <div className="flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5 text-champagne-dark shrink-0" />
                <select
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as CelebrationCategoryId | 'all')
                  }
                  className="w-full rounded-xl border border-champagne/40 bg-white px-3 py-2.5 text-xs"
                >
                  <option value="all">Todas las celebraciones (6)</option>
                  {(Object.keys(CATEGORY_LABELS) as CelebrationCategoryId[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="md:col-span-3">
              <select
                value={themeFilter}
                onChange={(e) => setThemeFilter(e.target.value as QuestionBankTheme | 'all')}
                className="w-full rounded-xl border border-champagne/40 bg-white px-3 py-2.5 text-xs"
              >
                <option value="all">Todas las temáticas</option>
                {(Object.keys(QUESTION_BANK_THEME_LABELS) as QuestionBankTheme[]).map((th) => (
                  <option key={th} value={th}>
                    {QUESTION_BANK_THEME_LABELS[th]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Barra de selección múltiple + crear pregunta reutilizable */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-graphite-muted">
              Selecciona las preguntas que desees incorporar. Quedarán{' '}
              <strong>pendientes de confirmar respuesta oficial</strong> sin inventar datos personales.
            </p>
            <div className="flex flex-wrap gap-2">
              {!isClient && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCreateCustom((s) => !s)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Guardar nueva en el banco
                </Button>
              )}
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={isCompetitiveLocked || selectedBankIds.length === 0}
                onClick={handleImportSelectedFromBank}
              >
                Agregar seleccionadas ({selectedBankIds.length})
              </Button>
            </div>
          </div>

          {/* Formulario para crear pregunta reutilizable en el banco */}
          {showCreateCustom && (
            <div className="space-y-3 rounded-3xl border border-champagne bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-emeraldDeep">
                Nueva plantilla reutilizable para futuros eventos ({kind === 'trivia' ? 'Trivia' : 'El gran dilema'})
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label className="text-[10px] font-bold uppercase text-graphite-muted">
                    Celebración
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as CelebrationCategoryId)}
                    className="mt-1 w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3 py-2 text-xs"
                  >
                    {(Object.keys(CATEGORY_LABELS) as CelebrationCategoryId[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase text-graphite-muted">
                    Temática
                  </label>
                  <select
                    value={newTheme}
                    onChange={(e) => setNewTheme(e.target.value as QuestionBankTheme)}
                    className="mt-1 w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3 py-2 text-xs"
                  >
                    {(Object.keys(QUESTION_BANK_THEME_LABELS) as QuestionBankTheme[]).map((th) => (
                      <option key={th} value={th}>
                        {QUESTION_BANK_THEME_LABELS[th]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Input
                label="Pregunta reutilizable *"
                value={newPrompt}
                onChange={(e) => setNewPrompt(e.target.value)}
                placeholder="Ej. ¿Cuál fue la anécdota más divertida de su noviazgo?"
              />

              <div className="grid gap-2.5 sm:grid-cols-2">
                <Input
                  label="Opción A sugerida"
                  value={newOptA}
                  onChange={(e) => setNewOptA(e.target.value)}
                />
                <Input
                  label="Opción B sugerida"
                  value={newOptB}
                  onChange={(e) => setNewOptB(e.target.value)}
                />
                {kind === 'trivia' && (
                  <>
                    <Input
                      label="Opción C sugerida"
                      value={newOptC}
                      onChange={(e) => setNewOptC(e.target.value)}
                    />
                    <Input
                      label="Opción D sugerida"
                      value={newOptD}
                      onChange={(e) => setNewOptD(e.target.value)}
                    />
                  </>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCreateCustom(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  variant="champagne"
                  size="sm"
                  onClick={handleCreateCustomBankQuestion}
                >
                  Guardar en el banco
                </Button>
              </div>
            </div>
          )}

          {/* Listado del banco */}
          <div className="grid gap-2.5 md:grid-cols-2">
            {(kind === 'trivia' ? filteredTriviaBank : filteredDilemmaBank).map((item) => {
              const alreadyInEvent =
                kind === 'trivia'
                  ? existingTriviaPrompts.has(item.prompt.trim().toLowerCase())
                  : existingDilemmaPrompts.has(item.prompt.trim().toLowerCase());
              const isSelected = selectedBankIds.includes(item.id);

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!alreadyInEvent && !isCompetitiveLocked) toggleSelectBankItem(item.id);
                  }}
                  className={`flex items-start gap-3 rounded-2xl border p-4 transition ${
                    alreadyInEvent
                      ? 'border-stone-200 bg-stone-50 opacity-65'
                      : isSelected
                        ? 'cursor-pointer border-emeraldDeep bg-emerald-50/40 shadow-sm'
                        : 'cursor-pointer border-champagne/30 bg-white hover:border-champagne'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      alreadyInEvent
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : isSelected
                          ? 'border-emeraldDeep bg-emeraldDeep text-ivory'
                          : 'border-stone-300 bg-white'
                    }`}
                  >
                    {(alreadyInEvent || isSelected) && <Check className="h-3.5 w-3.5" />}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-ivory-soft px-2 py-0.5 text-[10px] font-bold uppercase text-champagne-dark">
                        {CATEGORY_LABELS[item.category]}
                      </span>
                      <span className="text-[10px] text-graphite-muted">
                        · {QUESTION_BANK_THEME_LABELS[item.theme]}
                      </span>
                      {item.isCustom && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          Personalizada
                        </span>
                      )}
                      {alreadyInEvent && (
                        <span className="text-[10px] font-bold text-emerald-700">
                          · Ya en el evento
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 font-serif text-base font-semibold text-emeraldDeep">
                      {item.prompt}
                    </p>

                    {'suggestedOptionsPlaceholder' in item ? (
                      <p className="mt-1 text-[11px] text-graphite-muted">
                        Sugerencia editable: {item.suggestedOptionsPlaceholder.join(' · ')}
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] text-graphite-muted">
                        Opciones sugeridas: {item.suggestedOptionA} vs {item.suggestedOptionB}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
       * VISTA 2: IMPORTACIÓN MASIVA CSV / XLSX / TEXTO (SECCIÓN 14)
       * ═══════════════════════════════════════════════════════════════════════ */}
      {subView === 'import' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-champagne/35 bg-ivory-soft p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-emeraldDeep">
                  Formato oficial de {kind === 'trivia' ? 'Trivia' : 'El gran dilema'}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-graphite-muted">
                  {kind === 'trivia'
                    ? 'Pregunta | Opción A | Opción B | Opción C | Opción D | Respuesta correcta'
                    : 'Pregunta | Opción A | Opción B | Respuesta correcta | Explicación'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => downloadPlayImportTemplate(kind, 'csv')}
                >
                  <Download className="h-3.5 w-3.5" />
                  Plantilla .CSV
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => downloadPlayImportTemplate(kind, 'xlsx')}
                >
                  <Download className="h-3.5 w-3.5" />
                  Plantilla .XLSX
                </Button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emeraldDeep px-4 py-2 text-xs font-bold uppercase tracking-wider text-ivory hover:opacity-95">
                  <Upload className="h-3.5 w-3.5" />
                  Subir CSV / XLSX
                  <input
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    disabled={isCompetitiveLocked}
                    onChange={(e) => void handleFileImport(e)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                O pega tus preguntas directamente aquí:
              </label>
              <textarea
                rows={4}
                disabled={isCompetitiveLocked}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={
                  kind === 'trivia'
                    ? '¿Dónde fue su primer viaje? | Cartagena | Medellín | Santa Marta | Bogotá | A\n¿Cuál es su postre favorito? | Milhojas | Tiramisú | Helado | Brownie |'
                    : '¿Quién es más detallista? | Valeria | Alejandro | B | Siempre prepara sorpresas'
                }
                className="mt-1.5 w-full rounded-2xl border border-champagne/40 bg-white p-3 font-mono text-xs outline-none focus:border-emeraldDeep"
              />
              <div className="mt-2.5 flex justify-end">
                <Button
                  type="button"
                  variant="champagne"
                  size="sm"
                  disabled={isCompetitiveLocked}
                  onClick={handleAnalyzePaste}
                >
                  Validar antes de importar
                </Button>
              </div>
            </div>
          </div>

          {importError && (
            <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
              {importError}
            </div>
          )}

          {/* Vista previa de validación antes de guardar — Trivia */}
          {kind === 'trivia' && parsedTriviaRows.length > 0 && (
            <div className="space-y-3 rounded-3xl border border-champagne/40 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-emerald-100 px-3 py-1 font-bold text-emerald-800">
                    Válidas: {parsedTriviaRows.filter((r) => r.status === 'valid').length}
                  </span>
                  <span className="rounded-full bg-amber-100 px-3 py-1 font-bold text-amber-800">
                    Pendientes respuesta:{' '}
                    {parsedTriviaRows.filter((r) => r.status === 'pending_answer').length}
                  </span>
                  <span className="rounded-full bg-rose-100 px-3 py-1 font-bold text-rose-800">
                    Con error / duplicadas:{' '}
                    {
                      parsedTriviaRows.filter(
                        (r) =>
                          r.status === 'incomplete' ||
                          r.status === 'duplicate' ||
                          r.status === 'invalid_answer',
                      ).length
                    }
                  </span>
                </div>

                <Button type="button" variant="primary" size="sm" onClick={handleConfirmMassImport}>
                  Confirmar e importar válidas
                </Button>
              </div>

              <div className="space-y-2.5">
                {parsedTriviaRows.map((row, idx) => {
                  const isOk = row.status === 'valid' || row.status === 'pending_answer';
                  return (
                    <div
                      key={idx}
                      className={`rounded-2xl border p-3.5 text-xs ${
                        isOk ? 'border-emerald-200 bg-emerald-50/30' : 'border-rose-200 bg-rose-50/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-emeraldDeep">Fila #{row.rowNumber}</span>
                        {isOk ? (
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {row.status === 'valid'
                              ? `Válida (Oficial: ${['A', 'B', 'C', 'D'][row.correctIndex]})`
                              : 'Se importará pendiente de respuesta oficial'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {row.reason}
                          </span>
                        )}
                      </div>

                      {/* Corrección en línea antes de guardar */}
                      <div className="mt-2 grid gap-2 sm:grid-cols-6">
                        <input
                          type="text"
                          value={row.prompt}
                          onChange={(e) => {
                            const next = [...parsedTriviaRows];
                            const updatedPrompt = e.target.value;
                            const complete =
                              updatedPrompt.trim().length >= 4 &&
                              row.options.every((o) => o.trim().length > 0);
                            next[idx] = {
                              ...row,
                              prompt: updatedPrompt,
                              status: complete
                                ? row.correctConfirmed
                                  ? 'valid'
                                  : 'pending_answer'
                                : 'incomplete',
                              reason: complete ? undefined : row.reason,
                            };
                            setParsedTriviaRows(next);
                          }}
                          placeholder="Pregunta"
                          className="rounded-lg border border-champagne/40 bg-white px-2.5 py-1.5 sm:col-span-2"
                        />
                        {row.options.map((opt, oIdx) => (
                          <input
                            key={oIdx}
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const next = [...parsedTriviaRows];
                              const nextOpts = [...row.options] as [string, string, string, string];
                              nextOpts[oIdx] = e.target.value;
                              const complete =
                                row.prompt.trim().length >= 4 &&
                                nextOpts.every((o) => o.trim().length > 0);
                              next[idx] = {
                                ...row,
                                options: nextOpts,
                                status: complete
                                  ? row.correctConfirmed
                                    ? 'valid'
                                    : 'pending_answer'
                                  : 'incomplete',
                                reason: complete ? undefined : row.reason,
                              };
                              setParsedTriviaRows(next);
                            }}
                            placeholder={`Opción ${['A', 'B', 'C', 'D'][oIdx]}`}
                            className="rounded-lg border border-champagne/40 bg-white px-2 py-1.5"
                          />
                        ))}
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-[11px] text-graphite-muted">Respuesta oficial:</span>
                        {(['A', 'B', 'C', 'D'] as const).map((letter, lIdx) => (
                          <button
                            key={letter}
                            type="button"
                            onClick={() => {
                              const next = [...parsedTriviaRows];
                              const complete =
                                row.prompt.trim().length >= 4 &&
                                row.options.every((o) => o.trim().length > 0);
                              next[idx] = {
                                ...row,
                                correctIndex: lIdx as 0 | 1 | 2 | 3,
                                correctConfirmed: true,
                                status: complete ? 'valid' : 'incomplete',
                                reason: complete ? undefined : 'Completa todas las opciones.',
                              };
                              setParsedTriviaRows(next);
                            }}
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              row.correctConfirmed && row.correctIndex === lIdx
                                ? 'bg-emerald-600 text-white'
                                : 'border border-stone-300 bg-white text-graphite'
                            }`}
                          >
                            {letter}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Vista previa de validación antes de guardar — Dilemas */}
          {kind === 'dilemma' && parsedDilemmaRows.length > 0 && (
            <div className="space-y-3 rounded-3xl border border-champagne/40 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-emeraldDeep">
                  {
                    parsedDilemmaRows.filter(
                      (r) => r.status === 'valid' || r.status === 'pending_answer',
                    ).length
                  }{' '}
                  de {parsedDilemmaRows.length} dilemas listos para importar
                </span>
                <Button type="button" variant="primary" size="sm" onClick={handleConfirmMassImport}>
                  Confirmar e importar dilemas
                </Button>
              </div>

              <div className="space-y-2">
                {parsedDilemmaRows.map((row, idx) => {
                  const isOk = row.status === 'valid' || row.status === 'pending_answer';
                  return (
                    <div
                      key={idx}
                      className={`rounded-2xl border p-3.5 text-xs ${
                        isOk ? 'border-emerald-200 bg-emerald-50/30' : 'border-rose-200 bg-rose-50/40'
                      }`}
                    >
                      <div className="flex justify-between">
                        <strong>
                          #{row.rowNumber} · {row.prompt || '(Sin pregunta)'}
                        </strong>
                        <span className={isOk ? 'font-bold text-emerald-700' : 'font-bold text-rose-700'}>
                          {isOk
                            ? row.status === 'valid'
                              ? `Válida (${row.officialIndex === 0 ? 'A' : 'B'})`
                              : 'Pendiente de respuesta'
                            : row.reason}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
