// Ejecutar desde la raíz, después de compilar las dos versiones locales.
import {build} from 'vite'
import {copyFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
for (const outDir of ['dist','dist-before']){
  if(!existsSync(outDir+'/index.html'))continue
  await build({configFile:false,publicDir:false,resolve:{alias:{'@':resolve('src')}},
    define:{'process.env.NODE_ENV':'"production"'},
    build:{emptyOutDir:false,outDir,lib:{entry:'scripts/motion-preview/compare.ts',formats:['es'],fileName:()=> 'sample.js'}}})
  for(const name of ['sample.html','compare.html'])copyFileSync('scripts/motion-preview/'+name,outDir+'/'+name)
}
