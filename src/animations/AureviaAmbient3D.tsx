import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  AMBIENT_SECTION_PRESETS,
  MOTION_CONFIG,
  type AmbientSectionId,
} from './motionConfig';
import { useAureviaMotion } from './AureviaMotionProvider';
import './aureviaAnimations.css';

function createSeededRandom(seedStr: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface AureviaAmbient3DProps {
  section: AmbientSectionId;
  reducedMotion?: boolean;
  className?: string;
}

/**
 * Shared 6-layer GPU-composited 3D ambient backdrop system for Aurevia commercial sections:
 * - Zero extra WebGL contexts (coexists cleanly with existing WebGL stages)
 * - Auto-pauses when offscreen via IntersectionObserver AND when tab is hidden
 * - Respects quality tiers (`high`, `medium`, `light`) and `reducedMotion`
 * - Always `pointer-events: none` behind section content
 */
export const AureviaAmbient3D = memo(function AureviaAmbient3D({
  section,
  reducedMotion: reducedProp,
  className = '',
}: AureviaAmbient3DProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { reducedMotion: ctxReduced, quality } = useAureviaMotion();
  const isReduced = reducedProp ?? ctxReduced;
  const effectiveQuality = isReduced ? 'light' : quality;

  const [inView, setInView] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);

  const preset = AMBIENT_SECTION_PRESETS[section];
  const scale = MOTION_CONFIG.qualityScales[effectiveQuality];

  // Pause processing offscreen and restart cycle when returning to viewport
  useEffect(() => {
    const el = rootRef.current;
    if (!el || effectiveQuality === 'light' || typeof IntersectionObserver === 'undefined') return;

    const io = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { rootMargin: '80px 0px', threshold: 0.01 },
    );
    io.observe(el);

    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [effectiveQuality]);

  // Subtle cursor parallax on desktop high-quality mode (zero extra RAF loops)
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !inView || !scale.cursorParallax) return;

    const parent = el.parentElement;
    if (!parent) return;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = parent.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      el.style.setProperty('--aa3d-px', `${(-nx * preset.parallaxStrength).toFixed(1)}px`);
      el.style.setProperty('--aa3d-py', `${(-ny * preset.parallaxStrength).toFixed(1)}px`);
    };

    const onLeave = () => {
      el.style.setProperty('--aa3d-px', '0px');
      el.style.setProperty('--aa3d-py', '0px');
    };

    parent.addEventListener('pointermove', onMove, { passive: true });
    parent.addEventListener('pointerleave', onLeave);
    return () => {
      parent.removeEventListener('pointermove', onMove);
      parent.removeEventListener('pointerleave', onLeave);
    };
  }, [inView, preset.parallaxStrength, scale.cursorParallax]);

  const particles = useMemo(() => {
    const count = Math.round(preset.particleCount * scale.particles);
    if (count <= 0) return [];
    const rand = createSeededRandom(`aa3d-p-${section}`);
    return Array.from({ length: count }, (_, i) => {
      const left = preset.edgeOnly
        ? i % 2 === 0
          ? 3 + rand() * 20
          : 77 + rand() * 20
        : 4 + rand() * 92;
      const top = 6 + rand() * 88;
      const size = 3.8 + rand() * 3.2;
      const dur = (9.2 + rand() * 4.6) / preset.energy;
      return {
        id: i,
        left: `${left.toFixed(1)}%`,
        top: `${top.toFixed(1)}%`,
        size: `${size.toFixed(1)}px`,
        delay: `${(-rand() * dur).toFixed(2)}s`,
        dur: `${dur.toFixed(2)}s`,
      };
    });
  }, [preset.edgeOnly, preset.energy, preset.particleCount, scale.particles, section]);

  const bokehOrbs = useMemo(() => {
    const count = Math.round(preset.bokehCount * scale.bokeh);
    if (count <= 0) return [];
    const rand = createSeededRandom(`aa3d-b-${section}`);
    return Array.from({ length: count }, (_, i) => {
      const left = 8 + rand() * 84;
      const top = 12 + (i / Math.max(1, count)) * 74 + (rand() - 0.5) * 10;
      const size = 145 + rand() * 115;
      const dur = (8.2 + rand() * 3.8) / preset.energy;
      return {
        id: i,
        left: `${left.toFixed(1)}%`,
        top: `${top.toFixed(1)}%`,
        size: `${Math.round(size)}px`,
        delay: `${(-rand() * dur).toFixed(2)}s`,
        dur: `${dur.toFixed(2)}s`,
      };
    });
  }, [preset.bokehCount, preset.energy, scale.bokeh, section]);

  const brandStars = useMemo(() => {
    if (!preset.showGeometry || scale.geometry <= 0) return [];
    const count = Math.max(4, Math.round(8 * scale.geometry));
    const rand = createSeededRandom(`aa3d-s-${section}`);
    return Array.from({ length: count }, (_, i) => {
      const left = 5 + rand() * 90;
      const top = 8 + rand() * 84;
      const size = 9 + rand() * 5.5;
      const dur = (9.6 + rand() * 4.4) / preset.energy;
      return {
        id: i,
        left: `${left.toFixed(1)}%`,
        top: `${top.toFixed(1)}%`,
        size: `${Math.round(size)}px`,
        delay: `${(-rand() * dur).toFixed(2)}s`,
        dur: `${dur.toFixed(2)}s`,
      };
    });
  }, [preset.energy, preset.showGeometry, scale.geometry, section]);

  // Light / Reduced Motion mode: zero animation overhead, static subtle radial atmosphere only
  if (effectiveQuality === 'light') {
    return (
      <div
        aria-hidden="true"
        data-ambient-section={section}
        data-ambient-quality="light"
        className={`aa3d-root ${className}`}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              preset.tone === 'dark'
                ? `radial-gradient(ellipse 68% 52% at 50% 45%, ${preset.accentColor}12 0%, transparent 72%)`
                : `radial-gradient(ellipse 68% 52% at 50% 45%, ${preset.accentColor}0D 0%, transparent 72%)`,
          }}
        />
      </div>
    );
  }

  const isPaused = !inView || tabHidden;
  const beamAlpha = preset.tone === 'dark' ? '26' : '1E';
  const bokehAlpha = preset.tone === 'dark' ? '4C' : '34';
  const particleCore = preset.tone === 'dark' ? '#FFF8E6' : '#8C6226';
  const particleGlow = preset.tone === 'dark' ? `${preset.accentColor}B0` : `${preset.accentColor}75`;
  const starGlow = preset.tone === 'dark' ? `${preset.accentColor}CC` : `${preset.accentColor}88`;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-ambient-section={section}
      data-ambient-quality={effectiveQuality}
      className={`aa3d-root ${isPaused ? 'is-paused' : ''} ${className}`}
    >
      <div className="aa3d-stage">
        {preset.showBeam && (
          <div
            className="aa3d-beam"
            style={{
              background: `linear-gradient(118deg, transparent 30%, ${preset.accentColor}${beamAlpha} 48%, ${preset.accentColor}0F 58%, transparent 72%)`,
            }}
          />
        )}

        {bokehOrbs.map((orb) => (
          <span
            key={orb.id}
            className="aa3d-bokeh"
            style={{
              left: orb.left,
              top: orb.top,
              width: orb.size,
              height: orb.size,
              background: `radial-gradient(circle, ${preset.accentColor}${bokehAlpha} 0%, transparent 72%)`,
              animationDelay: orb.delay,
              animationDuration: orb.dur,
            }}
          />
        ))}

        {particles.map((p) => (
          <span
            key={p.id}
            className="aa3d-particle"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              background: `radial-gradient(circle, ${particleCore} 0%, ${preset.accentColor} 62%, transparent 100%)`,
              boxShadow: `0 0 12px ${particleGlow}`,
              animationDelay: p.delay,
              animationDuration: p.dur,
            }}
          />
        ))}

        {brandStars.map((st) => (
          <svg
            key={st.id}
            viewBox="0 0 24 24"
            className="aa3d-brand-star"
            style={{
              left: st.left,
              top: st.top,
              width: st.size,
              height: st.size,
              color: preset.accentColor,
              filter: `drop-shadow(0 0 10px ${starGlow})`,
              animationDelay: st.delay,
              animationDuration: st.dur,
            }}
          >
            <polygon points="12,1.5 19.5,12 12,22.5 4.5,12" fill="currentColor" />
          </svg>
        ))}
      </div>
    </div>
  );
});
