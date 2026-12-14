import { useEffect, useState } from 'react';

type LayoutShift = PerformanceEntry & { value: number; hadRecentInput: boolean };

export function usePreviewVitals() {
  const [vitals, setVitals] = useState<{ lcp: number | null; cls: number | null }>({ lcp: null, cls: null });

  useEffect(() => {
    if (typeof PerformanceObserver === 'undefined') return;
    const supported = PerformanceObserver.supportedEntryTypes;
    const observers: PerformanceObserver[] = [];

    if (supported.includes('largest-contentful-paint')) {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const entry = entries[entries.length - 1];
        if (entry) setVitals((current) => ({ ...current, lcp: entry.startTime }));
      });
      observer.observe({ type: 'largest-contentful-paint', buffered: true });
      observers.push(observer);
    }

    if (supported.includes('layout-shift')) {
      let start = 0;
      let last = 0;
      let score = 0;
      let max = 0;
      setVitals((current) => ({ ...current, cls: 0 }));
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as LayoutShift[]) {
          if (entry.hadRecentInput) continue;
          const time = entry.startTime;
          if (!last || time - last >= 1000 || time - start >= 5000) {
            start = time;
            score = 0;
          }
          last = time;
          score += entry.value;
          max = Math.max(score, max);
        }
        setVitals((current) => ({ ...current, cls: max }));
      });
      observer.observe({ type: 'layout-shift', buffered: true });
      observers.push(observer);
    }

    return () => observers.forEach((observer) => observer.disconnect());
  }, []);

  return vitals;
}
