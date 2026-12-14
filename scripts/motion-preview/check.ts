import {paintAmbient} from '../../src/components/cinematic/ambientPaint'
import {DEMO_EVENTS} from '../../src/features/demo/demoEventsData'
import {UNIVERSAL_STYLE_LIST} from '../../src/lib/stylePresets'
import {AUREVIA_COLOR_PALETTE_LIST,applyColorPaletteToConfig} from '../../src/features/templates/themes/aureviaColorPalettes'
import {AMBIENT_EFFECT_CATALOG,resolveEffectiveAmbientEffects} from '../../src/components/cinematic/AmbientSceneLayer'
import {motionConfigSchema} from '../../src/types/template.types'
const ids=AMBIENT_EFFECT_CATALOG.slice(1).map(v=>v.id)
const base=DEMO_EVENTS['baby-shower-emma'].config
const c=document.createElement('canvas')
c.width=128;c.height=238
const ctx=c.getContext('2d',{willReadFrequently:true})!
const log=document.querySelector('pre')!
const sample=(config:typeof base)=>{
 const {primary,secondary}=resolveEffectiveAmbientEffects(config)
 const result=[]
 for(const t of [4,7]){
  ctx.clearRect(0,0,c.width,c.height)
  if(primary!=='none')paintAmbient(ctx,primary,config,t,100)
  if(secondary!=='none')paintAmbient(ctx,secondary,config,t,100,true)
  const p=ctx.getImageData(0,0,c.width,c.height).data
  let left=0,right=0,hash=0
  for(let i=3;i<p.length;i+=4){
    if((i>>2)%c.width<c.width/2)left+=p[i];else right+=p[i]
    hash=(Math.imul(hash,31)+p[i])|0
  }
  if(!left||!right)throw Error(primary+' sin cobertura lateral')
  result.push(hash)
 }
 if(result[0]===result[1])throw Error(primary+' sin movimiento')
}
for(const primary of ids){
 for(const secondary of ['none',...ids.filter(x=>x!==primary)]){
   sample({...base,motion:motionConfigSchema.parse({...base.motion,ambientPrimaryEffect:primary,ambientSecondaryEffect:secondary})})
 }
 log.textContent+=primary+' ✓\n'
}
let cases=0
for(const style of UNIVERSAL_STYLE_LIST){
 for(const palette of AUREVIA_COLOR_PALETTE_LIST){
  const config=applyColorPaletteToConfig({...base,theme:style.theme,stylePresetId:style.id,motion:motionConfigSchema.parse(style.recommendedMotion)},palette.id)
  if(resolveEffectiveAmbientEffects(config).primary!=='none')sample(config)
  cases++
 }
}
log.textContent+=UNIVERSAL_STYLE_LIST.length+' colecciones × '+AUREVIA_COLOR_PALETTE_LIST.length+' paletas = '+cases+' ✓'
