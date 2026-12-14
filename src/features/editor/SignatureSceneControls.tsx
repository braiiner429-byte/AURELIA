import { useState } from 'react';
import { motionConfigSchema, signatureSceneSchema, type InvitationConfig, type SignatureScene } from '@/types/template.types';
import { SIGNATURE_EFFECTS, SIGNATURE_PALETTES, SIGNATURE_STYLES } from '@/features/templates/motion/signatureStudioCatalog';

const SECTIONS = [
  ['cover', 'Portada'], ['message', 'Mensaje'], ['countdown', 'Cuenta regresiva'],
  ['location', 'Ubicación'], ['gallery', 'Galería'], ['experiences', 'Experiencias'],
  ['rsvp', 'Confirmación'], ['footer', 'Cierre'],
] as const;

const selectClass = 'mt-1 w-full rounded-lg border border-champagne/50 bg-white px-2 py-2 text-sm text-graphite';

export function SignatureSceneControls({ config, onChange, onReplay }: {
  config: InvitationConfig; onChange: (next: InvitationConfig) => void; onReplay: () => void;
}) {
  const motion = config.motion ?? motionConfigSchema.parse({});
  const scene = motion.signatureScene;
  const [picked, setPicked] = useState<keyof SignatureScene['effects']>('light');
  const patch = (next?: SignatureScene) => onChange({ ...config, motion: { ...motion, signatureScene: next } });

  return (
    <section className="space-y-4 rounded-2xl border border-champagne/40 bg-[#FAF5EC] p-4 sm:p-5" aria-label="Signature Motion">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-serif text-xl font-semibold text-emeraldDeep">Signature Motion</h3>
        {scene && <button type="button" className="min-h-10 rounded-full border border-champagne/50 px-3 text-xs font-bold" onClick={onReplay}>Repetir apertura</button>}
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={Boolean(scene)} onChange={(event) => patch(event.target.checked ? signatureSceneSchema.parse({}) : undefined)} />
        Activar escena cinematográfica
      </label>
      {scene && <>
        <fieldset>
          <legend className="text-sm font-semibold">Estilo de movimiento</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {[...SIGNATURE_STYLES].sort((a, b) => Number(b.category === config.templateCategory) - Number(a.category === config.templateCategory)).map((style) => (
              <button type="button" key={style.name} className="rounded-full border border-champagne/50 bg-white px-3 py-2 text-xs font-semibold"
                onClick={() => patch(signatureSceneSchema.parse({ intensity: style.intensity, composition: style.composition, speed: style.speed,
                  effects: { particles: style.intensity !== 'sutil', interaction: style.category !== 'corporate' } }))}>
                {style.name}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm font-semibold">Intensidad
            <select className={selectClass} value={scene.intensity} onChange={(e) => patch({ ...scene, intensity: e.target.value as SignatureScene['intensity'] })}>
              <option value="sutil">Sutil</option><option value="elegante">Elegante</option><option value="deslumbrante">Deslumbrante</option>
            </select>
          </label>
          <label className="text-sm font-semibold">Composición de la foto
            <select className={selectClass} value={scene.composition} onChange={(e) => patch({ ...scene, composition: e.target.value as SignatureScene['composition'] })}>
              <option value="arco">Arco</option><option value="editorial">Editorial</option><option value="panoramica">Panorámica</option>
            </select>
          </label>
          <label className="text-sm font-semibold">Velocidad
            <select className={selectClass} value={scene.speed} onChange={(e) => patch({ ...scene, speed: e.target.value as SignatureScene['speed'] })}>
              <option value="slow">Suave</option><option value="balanced">Equilibrada</option><option value="lively">Viva</option>
            </select>
          </label>
        </div>
        <fieldset>
          <legend className="text-sm font-semibold">Combinar efectos</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {(Object.keys(SIGNATURE_EFFECTS) as Array<keyof SignatureScene['effects']>).map((id) => (
              <label key={id} className="flex min-h-10 items-center gap-2 rounded-lg border border-champagne/35 bg-white px-2 text-xs">
                <input type="checkbox" checked={scene.effects[id]} onFocus={() => setPicked(id)}
                  onChange={(e) => { setPicked(id); patch({ ...scene, effects: { ...scene.effects, [id]: e.target.checked } }); }} />
                {SIGNATURE_EFFECTS[id].label}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-graphite-muted">{SIGNATURE_EFFECTS[picked].description} {SIGNATURE_EFFECTS[picked].where}.</p>
        </fieldset>
        <details className="rounded-lg border border-champagne/35 p-3">
          <summary className="cursor-pointer text-sm font-semibold">Movimiento por sección</summary>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {SECTIONS.filter(([id]) => id === 'experiences' ? config.social?.enabled || config.playV2?.enabled : config.sections.some((s) => s.id === id && s.enabled)).map(([id, label]) =>
              <label key={id} className="text-xs font-semibold">{label}
                <select className={selectClass} value={scene.scenes[id] ?? 'automatica'} onChange={(e) => patch({ ...scene, scenes: { ...scene.scenes, [id]: e.target.value as SignatureScene['scenes'][string] } })}>
                  <option value="automatica">Recomendada</option><option value="tranquila">Tranquila</option>
                  <option value="protagonista">Protagonista</option><option value="estatica">Estática</option>
                </select>
              </label>)}
          </div>
        </details>
      </>}
    </section>
  );
}

export function SignaturePaletteControls({ config, onChange }: {
  config: InvitationConfig; onChange: (next: InvitationConfig) => void;
}) {
  return <fieldset className="space-y-2">
    <legend className="text-sm font-semibold">Paletas de Aurevia</legend>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {SIGNATURE_PALETTES.map(([label, secondary, backgroundColor, surfaceColor, accentColor, textColor]) =>
        <button key={label} type="button" className="flex flex-col items-center gap-1 rounded-lg border border-champagne/40 bg-white p-2 text-center text-xs"
          onClick={() => onChange({ ...config, theme: { ...config.theme, primaryColor: textColor, secondaryColor: secondary, backgroundColor, surfaceColor, accentColor, textColor } })}>
          <span className="flex gap-1" aria-hidden="true">{[backgroundColor, accentColor, textColor].map((color) => <i key={color} className="h-4 w-4 rounded-full border border-black/15" style={{ backgroundColor: color }} />)}</span>
          {label}
        </button>)}
    </div>
  </fieldset>;
}

export function SignaturePhotoFocus({ config, onChange }: { config: InvitationConfig; onChange: (next: InvitationConfig) => void }) {
  if (!config.heroPhotoPath) return null;
  const focus = config.heroPhotoFocalPoint ?? { x: 50, y: 50 };
  return <fieldset className="grid gap-2 rounded-lg border border-champagne/40 p-3 sm:grid-cols-2">
    <legend className="px-1 text-xs font-semibold">Encuadre de portada</legend>
    {(['x', 'y'] as const).map((axis) => <label key={axis} className="text-xs font-semibold">
      {axis === 'x' ? 'Horizontal' : 'Vertical'}
      <input className="block w-full accent-emeraldDeep" type="range" min="0" max="100" value={focus[axis]}
        onChange={(e) => onChange({ ...config, heroPhotoFocalPoint: { ...focus, [axis]: Number(e.target.value) } })} />
    </label>)}
  </fieldset>;
}
