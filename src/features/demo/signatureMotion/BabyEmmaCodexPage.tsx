import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { DemoEventPortalPage } from '../DemoEventPortalPage';
import type { InvitationPresentation } from '@/features/templates/components/UniversalInvitationRenderer';
import { BabyEmmaCover } from './PhotoLightFrame';
import { useSignatureMotion } from '@/features/templates/motion/useSignatureMotion';
import { usePreviewVitals } from './usePreviewVitals';
import { BABY_EMMA_PALETTE, configureBabyEmma, INITIAL_OPTIONS, MOTION_PRESETS, type MotionPreset } from './motionProfile';
import './signatureMotion.css';

const LABELS = {
  particles: 'Partículas',
  light: 'Iluminación',
  reflections: 'Reflejos',
  parallax: 'Parallax',
  interaction: 'Interacción',
} as const;

export default function BabyEmmaCodexPage() {
  const [params] = useSearchParams();
  const view = params.get('exp') ?? 'invitation';
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [preset, setPreset] = useState<MotionPreset>('deslumbrante');
  const [options, setOptions] = useState(INITIAL_OPTIONS);
  const [opening, setOpening] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [launcherHidden, setLauncherHidden] = useState(false);
  const [fps, setFps] = useState<number | null>(null);
  const motion = MOTION_PRESETS[preset];
  const { lcp, cls } = usePreviewVitals();
  const invitation = useMemo<InvitationPresentation>(() => ({
    configure: configureBabyEmma,
    cover: (config, signedUrls) => <BabyEmmaCover key={opening} config={config} signedUrls={signedUrls} />,
    atmosphere: (
      <div className="signature-atmosphere" aria-hidden="true">
        <div className="signature-halo signature-halo-left" />
        <div className="signature-halo signature-halo-right" />
        <div className="signature-halo signature-halo-rim" />
        <canvas className="signature-dust" ref={canvas} />
      </div>
    ),
  }), [opening]);
  useSignatureMotion({ root, canvas, preset, options, opening, view, panelOpen, setFps });

  useEffect(() => {
    function restorePanel(event: KeyboardEvent) {
      if (!event.altKey || !event.shiftKey || event.code !== 'KeyM') return;
      event.preventDefault();
      setLauncherHidden(false);
      setPanelOpen(true);
    }
    window.addEventListener('keydown', restorePanel);
    return () => window.removeEventListener('keydown', restorePanel);
  }, []);

  return (
    <div className="signature-motion" ref={root} data-preset={preset}
      data-particles={options.particles} data-light={options.light}
      data-reflections={options.reflections} data-parallax={options.parallax}
      style={{
        '--emma-base': BABY_EMMA_PALETTE.base, '--emma-shade': BABY_EMMA_PALETTE.shade,
        '--emma-ink': BABY_EMMA_PALETTE.ink, '--emma-muted': BABY_EMMA_PALETTE.muted,
        '--emma-metal': BABY_EMMA_PALETTE.metal, '--emma-gold': BABY_EMMA_PALETTE.gold,
        '--emma-pearl': BABY_EMMA_PALETTE.pearl, '--emma-light': motion.light,
      } as CSSProperties}>
      <DemoEventPortalPage forcedSlug="baby-shower-emma" planCode="memories" presentation={invitation} />
      {!launcherHidden && !panelOpen && (
        <button type="button" className="signature-panel-toggle" onClick={() => setPanelOpen(true)}>
          <SlidersHorizontal size={15} aria-hidden="true" /> Probar movimiento
        </button>
      )}
      {panelOpen && (
        <aside className="signature-panel" aria-label="Controles de movimiento">
          <header>
            <strong>Movimiento</strong>
            <button type="button" aria-label="Cerrar controles" onClick={() => setPanelOpen(false)}><X size={18} /></button>
          </header>
          <label className="signature-preset">
            Intensidad
            <select value={preset} onChange={(event) => setPreset(event.target.value as MotionPreset)}>
              <option value="sutil">Sutil</option><option value="elegante">Elegante</option><option value="deslumbrante">Deslumbrante</option>
            </select>
          </label>
          <div className="signature-options">
            {Object.entries(LABELS).map(([name, label]) => {
              const key = name as keyof typeof LABELS;
              return <label key={key}><input type="checkbox" checked={options[key]}
                onChange={(event) => setOptions({ ...options, [key]: event.target.checked })} /> {label}</label>;
            })}
          </div>
          <div className="signature-panel-actions">
            <button type="button" onClick={() => {
              window.scrollTo({ top: 0, behavior: 'instant' });
              setOpening((value) => value + 1);
            }}>Repetir apertura</button>
            <output aria-label="FPS aproximados">{fps === null ? '—' : fps} FPS</output>
          </div>
          <p className="signature-vitals">LCP {lcp === null ? "—" : (lcp / 1000).toFixed(2) + " s"} · CLS {cls === null ? "—" : cls.toFixed(3)}</p>
          <button type="button" className="signature-panel-hide" title="Volver a abrir con Alt + Mayús + M"
            onClick={() => { setPanelOpen(false); setLauncherHidden(true); }}>Ocultar panel</button>
        </aside>
      )}
    </div>
  );
}
