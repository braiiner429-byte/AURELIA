import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Sparkles } from 'lucide-react';
import { SECTION_LABELS, type InvitationConfig, type SectionId } from '@/types/template.types';

interface SortableSectionsListProps {
  sections: InvitationConfig['sections'];
  onReorder: (nextSections: InvitationConfig['sections']) => void;
  onToggle: (id: SectionId) => void;
}

export function SortableSectionsList({
  sections,
  onReorder,
  onToggle,
}: SortableSectionsListProps) {
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const activePointerId = useRef<number | null>(null);
  const draggingIdxRef = useRef<number | null>(null);
  const overIdxRef = useRef<number | null>(null);

  function commitMove(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || from >= sections.length || to >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onReorder(next);
  }

  function resolveTargetIndex(clientY: number): number {
    for (let i = 0; i < sections.length; i++) {
      const el = itemRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2) {
        return i;
      }
    }
    return sections.length - 1;
  }

  function handlePointerDown(index: number, event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    activePointerId.current = event.pointerId;
    draggingIdxRef.current = index;
    overIdxRef.current = index;
    setDraggingIdx(index);
    setOverIdx(index);
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (activePointerId.current !== event.pointerId || draggingIdxRef.current === null) return;
    const nextOver = resolveTargetIndex(event.clientY);
    if (nextOver !== overIdxRef.current) {
      overIdxRef.current = nextOver;
      setOverIdx(nextOver);
    }
  }

  function finishPointerDrag(event: PointerEvent<HTMLButtonElement>) {
    if (activePointerId.current !== event.pointerId) return;
    const from = draggingIdxRef.current;
    const to = overIdxRef.current;
    activePointerId.current = null;
    draggingIdxRef.current = null;
    overIdxRef.current = null;
    setDraggingIdx(null);
    setOverIdx(null);
    if (from !== null && to !== null && from !== to) {
      commitMove(from, to);
    }
  }

  function handleHandleKeyDown(index: number, event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowUp' && index > 0) {
      event.preventDefault();
      commitMove(index, index - 1);
    } else if (event.key === 'ArrowDown' && index < sections.length - 1) {
      event.preventDefault();
      commitMove(index, index + 1);
    } else if (event.key === 'Home' && index > 0) {
      event.preventDefault();
      commitMove(index, 0);
    } else if (event.key === 'End' && index < sections.length - 1) {
      event.preventDefault();
      commitMove(index, sections.length - 1);
    }
  }

  return (
    <div className="space-y-2">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-medium text-[#545963]">
          <Sparkles className="h-3.5 w-3.5 text-[#9A7842]" />
          Arrastra desde los seis puntos para reorganizar o activa/desactiva cada sección:
        </p>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#666B75]">
          {sections.filter((s) => s.enabled).length}/{sections.length} activas
        </span>
      </div>

      <div role="list" aria-label="Orden de secciones de la invitación" className="min-w-0 space-y-1.5">
        {sections.map((sec, idx) => {
          const isDragging = draggingIdx === idx;
          const showTopDrop = draggingIdx !== null && overIdx === idx && draggingIdx > idx;
          const showBottomDrop = draggingIdx !== null && overIdx === idx && draggingIdx < idx;

          return (
            <div
              key={sec.id}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              role="listitem"
              className={`relative min-w-0 max-w-full rounded-xl border px-2.5 py-2.5 transition-all duration-200 sm:px-3 ${
                isDragging
                  ? 'z-10 scale-[1.015] border-[#C5A572] bg-[#FAF7F2] shadow-md ring-2 ring-[#C5A572]/35'
                  : sec.enabled
                    ? 'border-[#E3E5E9] bg-white hover:border-[#C5A572]/60'
                    : 'border-[#EAECEF] bg-[#F7F8FA] opacity-75'
              }`}
            >
              {showTopDrop && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-1.5 left-2 right-2 h-1 rounded-full bg-[#C5A572] shadow-sm"
                />
              )}

              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <button
                    type="button"
                    aria-label={`Arrastrar sección ${SECTION_LABELS[sec.id]} (posición ${idx + 1} de ${sections.length}). Usa flechas arriba o abajo para reordenar con teclado.`}
                    onPointerDown={(e) => handlePointerDown(idx, e)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={finishPointerDrag}
                    onPointerCancel={finishPointerDrag}
                    onKeyDown={(e) => handleHandleKeyDown(idx, e)}
                    className="inline-flex h-8 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-[#666B75] transition hover:bg-[#F3ECE1] hover:text-[#292D35] active:cursor-grabbing focus:outline-none focus:ring-2 focus:ring-[#C5A572]"
                    title="Arrastrar para mover (o usar flechas del teclado)"
                  >
                    <GripVertical className="h-4 w-4" />
                  </button>

                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F5F6F8] text-[10px] font-bold text-[#545963]">
                    {idx + 1}
                  </span>

                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={sec.enabled}
                      onChange={() => onToggle(sec.id)}
                      className="h-4 w-4 shrink-0 accent-[#202227]"
                    />
                    <span className="truncate text-xs font-bold text-[#292D35]">
                      {SECTION_LABELS[sec.id]}
                    </span>
                  </label>
                </div>

                {/* Alternativa accesible compacta */}
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => commitMove(idx, idx - 1)}
                    aria-label={`Subir ${SECTION_LABELS[sec.id]}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-[#666B75] transition hover:border-[#E3E5E9] hover:bg-[#F5F6F8] hover:text-[#292D35] disabled:opacity-25"
                    title="Subir"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sections.length - 1}
                    onClick={() => commitMove(idx, idx + 1)}
                    aria-label={`Bajar ${SECTION_LABELS[sec.id]}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-[#666B75] transition hover:border-[#E3E5E9] hover:bg-[#F5F6F8] hover:text-[#292D35] disabled:opacity-25"
                    title="Bajar"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {showBottomDrop && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1.5 left-2 right-2 h-1 rounded-full bg-[#C5A572] shadow-sm"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
