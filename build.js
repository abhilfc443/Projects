import {build} from 'esbuild'
import {copyFileSync as cp} from 'node:fs'
await build({entryPoints:['app.js'],bundle:true,minify:true,outfile:'dist/app.js',format:'esm',external:['./pdf.mjs']})
for(const name of ['index.html','style.css'])cp(name,'dist/'+name)
for(const name of ['pdf','pdf.worker'])cp('node_modules/pdfjs-dist/build/'+name+'.min.mjs','dist/'+name+'.mjs')
cp('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2','dist/font.woff2')
