import {useEffect,useRef} from 'react';
import {useMotionPreferences} from './MotionContext';
import {ambientInk,paintAmbient} from './ambientPaint';
import type { AmbientEffectId, InvitationConfig } from '@/types/template.types';

export interface AmbientEffectMeta {
  id: AmbientEffectId;
  label: string;
  subtitle: string;
  categoryHint: string;
}

export const AMBIENT_EFFECT_CATALOG: AmbientEffectMeta[] = [
  { id: 'none', label: 'Sin efecto', subtitle: 'Superficie limpia y serena.', categoryHint: 'Minimalista' },
  { id: 'golden_dust', label: 'Golden Dust', subtitle: 'Polvo dorado fino con desplazamiento orgánico.', categoryHint: 'Bodas · Galas' },
  { id: 'champagne_lights', label: 'Champagne Lights', subtitle: 'Reflejos cálidos y luces ambientales desenfocadas.', categoryHint: 'Bodas · Cumpleaños' },
  { id: 'silk_motion', label: 'Silk Motion', subtitle: 'Ondulaciones elegantes inspiradas en tejidos satinados.', categoryHint: 'Bodas · XV Años' },
  { id: 'floating_petals', label: 'Floating Petals', subtitle: 'Pétalos flotantes con rotación y caída orgánica.', categoryHint: 'Bodas · Floral' },
  { id: 'botanical_motion', label: 'Botanical Motion', subtitle: 'Hojas y trazos botánicos con movimiento natural.', categoryHint: 'Jardín · Campestre' },
  { id: 'crystal_glow', label: 'Crystal Glow', subtitle: 'Destellos nacarados y reflejos cristalinos.', categoryHint: 'XV Años · Gala' },
  { id: 'celestial_dreams', label: 'Celestial Dreams', subtitle: 'Estrellas suaves y destellos celestiales delicados.', categoryHint: 'Baby Shower · XV' },
  { id: 'floating_clouds', label: 'Floating Clouds', subtitle: 'Nubes etéreas con desplazamiento lento y profundidad.', categoryHint: 'Baby Shower' },
  { id: 'editorial_lines', label: 'Editorial Lines', subtitle: 'Líneas arquitectónicas con trazo geométrico refinado.', categoryHint: 'Corporativos · Moderno' },
  { id: 'aurora_light', label: 'Aurora Light', subtitle: 'Degradados luminosos suaves adaptados a la paleta.', categoryHint: 'Cumpleaños · Gala' },
  { id: 'pearl_reflections', label: 'Pearl Reflections', subtitle: 'Reflejos nacarados de perla sobre papel luminoso.', categoryHint: 'XV Años · Bodas' },
  { id: 'celebration_sparkle', label: 'Celebration Sparkle', subtitle: 'Destellos festivos sofisticados sin ruido visual.', categoryHint: 'Cumpleaños · Brindis' },
  { id: 'watercolor_motion', label: 'Watercolor Motion', subtitle: 'Velos suaves de acuarela orgánica en movimiento.', categoryHint: 'Baby Shower · Romántico' },
  { id: 'luxury_spotlight', label: 'Luxury Spotlight', subtitle: 'Iluminación ambiental escénica que recorre la portada.', categoryHint: 'Graduaciones · Gala' },
];

export function resolveEffectiveAmbientEffects(config: InvitationConfig): {
  primary: AmbientEffectId;
  secondary: AmbientEffectId;
  color: string;
  opacity: number;
  density: 'low' | 'medium' | 'high';
  speedMs: number;
} {
  const m = config.motion;
  const color = ambientInk(config);
  const opacity = m?.ambientOpacity ?? (m?.lightingIntensity === 'medium' ? 0.88 : 0.65);
  const density = m?.particlesDensity ?? 'low';
  const speedMs = m?.ambientSpeed === 'lively' ? 5000 : m?.ambientSpeed === 'slow' ? 11000 : 8000;

  let primary: AmbientEffectId = m?.ambientPrimaryEffect ?? 'none';
  if (m?.ambientPrimaryEffect === undefined) {
    if (m?.particlesEnabled) {
      if (m.particlesType === 'golden_dust') primary = 'golden_dust';
      else if (m.particlesType === 'petals') primary = 'floating_petals';
      else if (m.particlesType === 'bokeh') primary = 'champagne_lights';
      else if (m.particlesType === 'crystal') primary = 'crystal_glow';
    }
    if (primary === 'none') {
      if (m?.lightingEffect === 'cinematic_light') primary = 'luxury_spotlight';
      else if (m?.lightingEffect === 'silk_motion') primary = 'silk_motion';
      else if (m?.lightingEffect === 'crystal_light') primary = 'crystal_glow';
      else if (m?.lightingEffect === 'ambient_glow') primary = 'aurora_light';
    }
  }

  const secondary: AmbientEffectId =
    m?.ambientSecondaryEffect && m.ambientSecondaryEffect !== primary
      ? m.ambientSecondaryEffect
      : 'none';

  return { primary, secondary, color, opacity, density, speedMs };
}

// Use the actual scrollport, including catalog modals and nested Studio previews.
export function ambientScrollport(node:HTMLElement){
  for(let p=node.parentElement;p&&p!==document.body;p=p.parentElement){
    if(p.hasAttribute('data-invitation-preview-scroll')||/^(auto|scroll|overlay)$/.test(getComputedStyle(p).overflowY))return p;
  }
  return null;
}

export function AmbientSceneLayer({config,thumbnail,active=false}:{config:InvitationConfig; thumbnail?:AmbientEffectId;active?:boolean}){
  const clock=useRef(6);
  const travel=useRef<number>();
  const ref=useRef<HTMLCanvasElement>(null);
  const {reducedMotion}=useMotionPreferences();
  const {primary,secondary,opacity,speedMs}=resolveEffectiveAmbientEffects(config);
  const effect=thumbnail??primary;
  const enabled=effect!=='none'||(!thumbnail&&secondary!=='none');
  useEffect(()=>{
    const canvas=ref.current;
    if(!canvas||!enabled)return;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const host=canvas.parentElement?.parentElement?.parentElement;
    const scroller=host?ambientScrollport(host):null;
    const lite=document.body.classList.contains('aurevia-lite')||!!(navigator as Navigator & {connection?:{saveData:boolean}}).connection?.saveData || navigator.hardwareConcurrency<=4;
    const animate=!reducedMotion && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && (!thumbnail||active);
    let visible=false,frame=0,last=0;
    let origin=0;
    function measureOrigin(){
      if(!host||thumbnail)return;
      origin=host.getBoundingClientRect().top-(scroller?.getBoundingClientRect().top??0)+(scroller?.scrollTop??window.scrollY);
    }
    function draw(){
      if(!canvas||!ctx)return;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      const target=thumbnail||!animate?0:Math.max(0,(scroller?.scrollTop??window.scrollY)-origin);
      const previous=travel.current??target;
      travel.current=previous+Math.max(-46,Math.min(46,(target-previous)*.24));
      const scroll=animate?travel.current:0;
      if(effect!=='none')paintAmbient(ctx,effect,config,clock.current,scroll);
      if(!thumbnail&&secondary!=='none')paintAmbient(ctx,secondary,config,clock.current,scroll,true);
    }
    function tick(now:number){
      if(!last||now-last>=1000/(lite?20:30)-1){
        clock.current+=last?Math.min(80,now-last)*8/speedMs:0;
        last=now;draw();
      }
      frame=requestAnimationFrame(tick);
    }
    function start(){
      cancelAnimationFrame(frame);last=0;
      if(visible&&!document.hidden){
        draw();if(animate)frame=requestAnimationFrame(tick);
      }
    }
    function resize(){
      if(!canvas)return;
      measureOrigin();
      if(!thumbnail){
        const height=Math.min(host?.clientHeight||Infinity,scroller?.clientHeight||document.documentElement.clientHeight);
        canvas.style.height=height+'px';
      }
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const ratio=Math.min(devicePixelRatio,lite||thumbnail?1:1.5,Math.sqrt(870000/(w*h)));
      const width=Math.round(w*ratio),height=Math.round(h*ratio);
      if(canvas.width===width&&canvas.height===height)return;
      canvas.width=width;canvas.height=height;
      if(visible)draw();
    }
    // Reflect light only as the existing photograph enters the viewport.
    const frameElement=host?.querySelector<HTMLElement>('[data-ambient-frame]');
    let reflection:Animation|undefined;
    const entry=animate&&!thumbnail&&frameElement&&!config.motion?.signatureScene&&config.motion?.goldSweepEnabled!==false
      ?new IntersectionObserver(([e])=>{
        if(!e.isIntersecting||e.intersectionRatio<.28)return;
        entry?.disconnect();
        reflection=frameElement.animate([
          {outline:'1px solid transparent',outlineOffset:'0px'},
          {outline:'2px solid '+ambientInk(config),outlineOffset:'3px',offset:.42},
          {outline:'1px solid transparent',outlineOffset:'6px'}
        ],{duration:speedMs*.23,easing:'ease-out'});
      },{threshold:.28}):undefined;
    if(frameElement)entry?.observe(frameElement);
    const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;start()});
    const size=new ResizeObserver(resize);
    resize();observer.observe(canvas);size.observe(canvas);if(host&&!thumbnail)size.observe(host);if(scroller&&!thumbnail)size.observe(scroller);
    window.addEventListener('resize',resize);
    document.addEventListener('visibilitychange',start);
    return ()=>{entry?.disconnect();reflection?.cancel();observer.disconnect();size.disconnect();cancelAnimationFrame(frame);
      window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',start)};
  },[active,config,effect,enabled,reducedMotion,secondary,speedMs,thumbnail]);
  if(!enabled)return null;
  if(thumbnail)return <canvas aria-hidden ref={ref} className="block h-full w-full"/>;
  // Independent feathering avoids opaque rectangular edges at any aspect ratio.
  const vignette='radial-gradient(ellipse at 50% 49%,#0002 0%,#0004 35%,#000e 74%,#000 96%)';
  const sides='linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)';
  const ends='linear-gradient(180deg,transparent,#000 6%,#000 94%,transparent)';
  return <div aria-hidden className="pointer-events-none absolute inset-0 z-[12]">
    <div className="sticky top-0 w-full" style={{maskImage:sides,WebkitMaskImage:sides}}>
      <canvas ref={ref} data-ambient={primary} data-complement={secondary} className="block w-full"
        style={{opacity,maskImage:ends+','+vignette,WebkitMaskImage:ends+','+vignette,
          WebkitMaskComposite:'source-in',maskComposite:'intersect'}}/>
    </div>
  </div>;
}
