// Ejecutar desde la raíz, después de compilar las dos versiones locales.
import {build} from 'vite'
import {copyFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
for (const outDir of ['dist-responsive','dist']){
  if(!existsSync(outDir+'/index.html'))continue
  await build({configFile:false,publicDir:false,resolve:{alias:{'@':resolve('src')}},
    define:{'process.env.NODE_ENV':'"production"'},
    build:{emptyOutDir:false,outDir,lib:{entry:'scripts/motion-preview/compare.ts',formats:['es'],fileName:()=> 'sample.js'}}})
  for(const name of ['sample.html','compare.html'])copyFileSync('scripts/motion-preview/'+name,outDir+'/'+name)
}

await build({configFile:false,publicDir:false,resolve:{alias:{'@':resolve('src')}},
  define:{'process.env.NODE_ENV':'"production"'},esbuild:{jsx:'automatic'},
  build:{emptyOutDir:false,outDir:'dist-responsive',lib:{entry:'scripts/motion-preview/check.ts',formats:['es'],fileName:()=> 'check.js'}}})
copyFileSync('scripts/motion-preview/review.html','dist-responsive/review.html')
