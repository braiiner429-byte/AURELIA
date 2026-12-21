import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { detectDeviceMotionQuality, type MotionQualityTier } from './motionConfig';

interface AureviaMotionContextValue {
  reducedMotion: boolean;
  quality: MotionQualityTier;
}

const AureviaMotionContext = createContext<AureviaMotionContextValue>({
  reducedMotion: false,
  quality: 'high',
});

export function AureviaMotionProvider({
  reducedMotion,
  children,
}: {
  reducedMotion: boolean;
  children: ReactNode;
}) {
  const [quality, setQuality] = useState<MotionQualityTier>(() =>
    detectDeviceMotionQuality(reducedMotion),
  );

  useEffect(() => {
    const sync = () => setQuality(detectDeviceMotionQuality(reducedMotion));
    sync();
    window.addEventListener('resize', sync, { passive: true });
    return () => window.removeEventListener('resize', sync);
  }, [reducedMotion]);

  const value = useMemo<AureviaMotionContextValue>(
    () => ({ reducedMotion, quality }),
    [reducedMotion, quality],
  );

  return (
    <AureviaMotionContext.Provider value={value}>
      {children}
    </AureviaMotionContext.Provider>
  );
}

export function useAureviaMotion() {
  return useContext(AureviaMotionContext);
}
