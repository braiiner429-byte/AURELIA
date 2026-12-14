import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';

interface MotionPreferencesContextValue {
  /** True when user OS prefers reduced motion OR user toggled reduced effects */
  reducedMotion: boolean;
  /** True specifically when the user manually toggled effects off */
  userDisabledEffects: boolean;
  toggleEffects: () => void;
}

const MotionPreferencesContext = createContext<MotionPreferencesContextValue>({
  reducedMotion: false,
  userDisabledEffects: false,
  toggleEffects: () => {},
});

const STORAGE_KEY = 'aurevia_reduced_effects';

export function MotionPreferencesProvider({
  children,
  overrideReducedMotion,
}: {
  children: ReactNode;
  overrideReducedMotion?: boolean;
}) {
  const [osPrefersReduced, setOsPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  const [userDisabledEffects, setUserDisabledEffects] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setOsPrefersReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggleEffects = () => {
    setUserDisabledEffects((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

  const reducedMotion =
    typeof overrideReducedMotion === 'boolean'
      ? overrideReducedMotion
      : osPrefersReduced || userDisabledEffects;

  return (
    <MotionPreferencesContext.Provider
      value={{ reducedMotion, userDisabledEffects, toggleEffects }}
    >
      {children}
    </MotionPreferencesContext.Provider>
  );
}

export function useMotionPreferences() {
  return useContext(MotionPreferencesContext);
}

/**
 * Tracks whether an element is currently intersecting the viewport.
 * Used both to trigger one-shot reveal animations and to pause offscreen decorative animations.
 */
export function useViewportVisibility<T extends HTMLElement = HTMLDivElement>(
  options: { once?: boolean; threshold?: number; rootMargin?: string } = {},
): { ref: RefObject<T>; isVisible: boolean; hasBeenVisible: boolean } {
  const { once = false, threshold = 0.12, rootMargin = '0px 0px -40px 0px' } = options;
  const ref = useRef<T>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [hasBeenVisible, setHasBeenVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      setHasBeenVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            setHasBeenVisible(true);
            if (once) observer.disconnect();
          } else if (!once) {
            setIsVisible(false);
          }
        }
      },
      { threshold, rootMargin },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once, threshold, rootMargin]);

  return { ref, isVisible, hasBeenVisible };
}
