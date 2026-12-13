import { useCallback, useMemo, useState } from 'react';
import { CurvedArcStage, type CurvedArcItem } from './CurvedArcStage';
import { CURVED_MEMORIES } from './memoriesCurvedData';
import { MemoriesDetailDialog } from './MemoriesDetailDialog';

export default function MemoriesCurvedStage({
  reducedMotion,
  onFallback,
}: {
  reducedMotion: boolean;
  onFallback: () => void;
}) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const arcItems = useMemo<readonly CurvedArcItem[]>(
    () =>
      CURVED_MEMORIES.map((item) => ({
        id: item.id,
        src: item.src,
        fallbackSrc: item.fallbackSrc,
        alt: item.alt,
        title: item.title,
        subtitle: item.celebration,
        focus: item.focus,
      })),
    [],
  );

  const openMemory = useCallback((index: number) => {
    setSelectedIdx(index);
  }, []);

  const closeMemory = useCallback(() => {
    setSelectedIdx(null);
  }, []);

  return (
    <>
      <CurvedArcStage
        items={arcItems}
        reducedMotion={reducedMotion}
        onFallback={onFallback}
        zoomOnSelect
        selectedExternalIdx={selectedIdx}
        onCenterItemClick={openMemory}
        ariaLabel="Galería curva interactiva de recuerdos"
        prevAriaLabel="Recuerdo anterior en el arco"
        nextAriaLabel="Siguiente recuerdo en el arco"
      />

      <MemoriesDetailDialog
        items={CURVED_MEMORIES}
        activeIndex={selectedIdx}
        onSelectIndex={openMemory}
        onClose={closeMemory}
      />
    </>
  );
}
