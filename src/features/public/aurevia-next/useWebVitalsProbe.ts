import { useEffect, useState } from 'react';

export interface WebVitalsSnapshot {
  lcpMs: number | null;
  cls: number;
  inpMs: number | null;
}

interface EventTimingEntry extends PerformanceEntry {
  interactionId?: number;
  processingStart?: number;
  processingEnd?: number;
}

/**
 * Mide LCP, CLS e INP reales mediante PerformanceObserver nativo conforme a la especificación W3C:
 * - CLS ignora entradas con `hadRecentInput`.
 * - INP evalúa exclusivamente interacciones reales del usuario (`interactionId > 0`: clic, toque, teclado),
 *   excluyendo eventos continuos `pointermove`/`mouseover` (`interactionId === 0`).
 */
export function useWebVitalsProbe(enabled: boolean): WebVitalsSnapshot {
  const [metrics, setMetrics] = useState<WebVitalsSnapshot>({
    lcpMs: null,
    cls: 0,
    inpMs: null,
  });

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
      return;
    }

    let clsValue = 0;
    const interactionMap = new Map<number, number>();
    const observers: PerformanceObserver[] = [];

    try {
      const lcpObs = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) {
          setMetrics((prev) => ({ ...prev, lcpMs: Math.round(last.startTime) }));
        }
      });
      lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
      observers.push(lcpObs);
    } catch {
      // Navegador sin soporte buffered LCP
    }

    try {
      const clsObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & { hadRecentInput?: boolean; value?: number }
        >) {
          if (!entry.hadRecentInput && typeof entry.value === 'number') {
            clsValue += entry.value;
          }
        }
        setMetrics((prev) => ({ ...prev, cls: Number(clsValue.toFixed(4)) }));
      });
      clsObs.observe({ type: 'layout-shift', buffered: true });
      observers.push(clsObs);
    } catch {
      // Navegador sin soporte layout-shift
    }

    try {
      const inpObs = new PerformanceObserver((list) => {
        let updated = false;
        for (const entry of list.getEntries() as EventTimingEntry[]) {
          if (!entry.interactionId || entry.interactionId <= 0) continue;
          const prevDur = interactionMap.get(entry.interactionId) ?? 0;
          if (entry.duration > prevDur) {
            interactionMap.set(entry.interactionId, entry.duration);
            updated = true;
          }
        }
        if (updated && interactionMap.size > 0) {
          let worst = 0;
          for (const d of interactionMap.values()) {
            if (d > worst) worst = d;
          }
          setMetrics((prev) => ({ ...prev, inpMs: Math.round(worst) }));
        }
      });
      inpObs.observe({
        type: 'event',
        buffered: true,
        durationThreshold: 16,
      } as PerformanceObserverInit);
      observers.push(inpObs);
    } catch {
      // Ignorar si Event Timing API no está disponible
    }

    return () => {
      for (const obs of observers) obs.disconnect();
    };
  }, [enabled]);

  return metrics;
}
