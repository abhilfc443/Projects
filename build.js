import {build} from 'esbuild'
import {copyFileSync as cp} from 'node:fs'
await build({entryPoints:['app.js'],bundle:true,minify:true,outfile:'dist/app.js',format:'esm',external:['./pdf.mjs']})
for(const name of ['index.html','style.css'])cp(name,'dist/'+name)
for(const name of ['pdf','pdf.worker'])cp('node_modules/pdfjs-dist/build/'+name+'.min.mjs','dist/'+name+'.mjs')
cp('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2','dist/font.woff2')
import {readFileSync as read,mkdirSync} from 'node:fs'
const assets={}
for(const name of ['app.js','index.html','style.css','pdf.mjs','pdf.worker.mjs','font.woff2','NOTICE.txt']){
 assets[name]=[({js:'text/javascript',mjs:'text/javascript',html:'text/html; charset=utf-8',css:'text/css',woff2:'font/woff2',txt:'text/plain'})[name.split('.').pop()],read('dist/'+name).toString('base64')]
}
mkdirSync('dist/server',{recursive:true})
await build({stdin:{contents:'const assets='+JSON.stringify(assets)+';'+read('worker.js','utf8')},outfile:'dist/server/index.js',format:'esm'})
