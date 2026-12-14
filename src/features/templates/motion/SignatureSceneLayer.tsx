import { useId, useRef, type CSSProperties, type RefObject } from 'react';
import type { InvitationConfig } from '@/types/template.types';
import { MOTION_PRESETS } from './signatureScenePresets';
import { useSignatureMotion } from './useSignatureMotion';
import './signatureScene.css';

const ignoreFps = () => {};

export function SignatureSceneLayer({ root, config, opening = 0 }: {
  root: RefObject<HTMLDivElement>;
  config: InvitationConfig;
  opening?: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = config.motion!.signatureScene!;
  const accent = config.theme.accentColor;
  useSignatureMotion({
    root, canvas, preset: scene.intensity, options: scene.effects, opening, view: 'invitation',
    panelOpen: false, setFps: ignoreFps, surface: scene, color: accent,
  });
  return (
    <div className="signature-scene-track" aria-hidden="true">
      <div className="signature-scene-field"
        data-light={scene.effects.light}
        style={{ '--signature-accent': accent, '--signature-surface': config.theme.surfaceColor,
          '--signature-light': MOTION_PRESETS[scene.intensity].light, '--signature-speed': scene.speed === 'slow' ? 1.35 : scene.speed === 'lively' ? .7 : 1 } as CSSProperties}>
        <span className="signature-scene-glow" />
        <span className="signature-scene-glow signature-scene-glow-end" />
        <canvas ref={canvas} />
      </div>
    </div>
  );
}

export function SignatureFrameLight({ composition }: { composition: 'arco' | 'editorial' | 'panoramica' }) {
  const id = useId();
  const radius = composition === 'arco' ? '49%' : composition === 'panoramica' ? '4%' : '6%';
  const yRadius = composition === 'arco' ? '30%' : '6%';
  return (
    <svg className="signature-scene-edge" width="100%" height="100%" aria-hidden="true">
      <defs><linearGradient id={id}><stop stopColor="var(--ev-accent)" /><stop offset=".52" stopColor="#fff8ea" />
        <stop offset="1" stopColor="var(--ev-accent)" /></linearGradient></defs>
      <rect x="1%" y="1%" width="98%" height="98%" rx={radius} ry={yRadius} fill="none" stroke={`url(#${id})`} strokeWidth="1" />
      <rect className="signature-scene-sweep" x="1%" y="1%" width="98%" height="98%" rx={radius} ry={yRadius}
        pathLength="100" fill="none" stroke="#fff8ea" strokeWidth="2.5" strokeDasharray="9 91" />
    </svg>
  );
}
