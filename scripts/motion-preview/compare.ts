import {DEMO_EVENTS} from '../../src/features/demo/demoEventsData'
import {listLocalManagedEvents,saveLocalManagedEvent} from '../../src/features/play-v2/localEventStore'
import {motionConfigSchema} from '../../src/types/template.types'
const samples = [
 ['baby-shower-emma','celestial_dreams','floating_clouds','#AA78A8'],
 ['xv-isabella','golden_dust','champagne_lights','#DAAB50'],
 ['marble-signature','silk_motion','pearl_reflections','#B38867'],
 ['boda-valeria-alejandro','botanical_motion','floating_petals','#A47D64'],
 ['cumpleanos-golden-night','celebration_sparkle','aurora_light','#D3A85D'],
 ['graduacion-valentina','crystal_glow','luxury_spotlight','#B99954'],
 ['aurevia-business-summit-2027','editorial_lines','champagne_lights','#93B5CC'],
 ['baby-shower-emma','watercolor_motion','champagne_lights','#E7ABB1']
] as const
const idx=Number(new URLSearchParams(location.search).get('id')||0)
const [slug,primary,secondary,color]=samples[idx]
const demo=DEMO_EVENTS[slug]
const id='responsive-'+idx+'-'+slug
const list=listLocalManagedEvents()
if(!list.some(e=>e.id===id)) {
const config={...demo.config,heroPhotoPath:demo.config.heroPhotoPath||demo.coverPhotoUrl,
motion:motionConfigSchema.parse({...demo.config.motion,ambientPrimaryEffect:primary,ambientSecondaryEffect:secondary, lightingColor:color,ambientDepth:'cinematic',particlesDensity:'medium',ambientOpacity:.85,ambientAutoColor:false,introType:'none'})}
saveLocalManagedEvent({...list[0],id,slug:id,title:config.title,config,rehearsal:undefined})
}
location.replace('/local/'+(location.search.includes('final')?'invitacion/':'studio/')+id)
