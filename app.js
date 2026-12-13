import {createIcons,LayoutDashboard,Folder,Moon,User,History,CircleHelp,WandSparkles,FileUser,BriefcaseBusiness,ShieldCheck,ScanLine,X} from 'lucide'
import {unzipSync,strFromU8} from 'fflate'
import {analyze} from './engine.js'
createIcons({icons:{LayoutDashboard,Folder,Moon,User,History,CircleHelp,WandSparkles,FileUser,BriefcaseBusiness,ShieldCheck,ScanLine,X}})
const $=id=>document.getElementById(id)
const dialog=document.querySelector('dialog'),cv=$('cv'),jd=$('jd'),role=$('role'),drop=$('drop')
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function switchMode(paste){
 cv.hidden=!paste;drop.hidden=paste
 $('upload').classList.toggle('on',!paste);$('paste').classList.toggle('on',paste)
}
$('upload').onclick=()=>switchMode(false)
$('paste').onclick=()=>{switchMode(true);cv.focus()}
jd.oninput=()=>$('count').textContent=jd.value.length+' characters'
$('demo').onclick=()=>{
 switchMode(true)
 filename='Example resume';$('company').value='Orbit Studio';role.value='Frontend Engineer'
 cv.value='Sam Chen · sam@example.org\n\nEXPERIENCE\nBuilt React dashboards with JavaScript, HTML and CSS for 800 users. Reduced page load time by 32%. Collaborated with design using Figma and Git.\n\nEDUCATION\nBSc Computer Science'
 jd.value='Build accessible dashboards with React, TypeScript, HTML and CSS. Collaborate with design using Figma. Required skills include JavaScript, Git and testing. Preferred skills include Next.js and AWS.'
 jd.oninput();$('error').textContent=''
}
$('clear').onclick=()=>{filename='';$('company').value=cv.value=jd.value=role.value=$('error').textContent='';jd.oninput();switchMode(false)}
async function extract(file){
 if(file.size>5242880)throw Error('Choose a file under 5 MB.')
 const data=new Uint8Array(await file.arrayBuffer())
 if(/\.txt$/i.test(file.name))return new TextDecoder().decode(data)
 if(/\.docx$/i.test(file.name)){
 const files=unzipSync(data,{filter:f=>f.name==='word/document.xml'&&f.originalSize<8000000})
 const doc=new DOMParser().parseFromString(strFromU8(files['word/document.xml']),'application/xml')
 return Array.from(doc.getElementsByTagNameNS('*','p'),p=>p.textContent).join('\n')
 }
 if(!/\.pdf$/i.test(file.name))throw Error('Choose a PDF, DOCX or TXT file.')
 const pdf=await import('./pdf.mjs')
 pdf.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.mjs',import.meta.url).href
 const doc=await pdf.getDocument({data,isEvalSupported:false}).promise
 try{
 if(doc.numPages>30)throw Error('Choose a PDF of 30 pages or fewer.')
 const lines=[]
 for(let n=1;n<=doc.numPages;n++){
 const page=await doc.getPage(n)
 const text=await page.getTextContent()
 lines.push(text.items.map(i=>i.str+(i.hasEOL?'\n':'')).join(' '))
 }
 return lines.join('\n')
 }finally{await doc.destroy()}
}
async function read(file){
 if(!file||drop.disabled)return
 $('error').textContent='Reading file…'
 for(const id of ['drop','run','paste','demo','clear'])$(id).disabled=true
 try{
 const text=(await extract(file)).trim()
 if(text.length<20||text.length>80000)throw Error('Use 20–80,000 characters of selectable text. Scans need OCR.')
 filename=file.name;cv.value=text;switchMode(true);$('error').textContent=''
 }catch(e){$('error').textContent=/^(Choose|Use )/.test(e.message)?e.message:'Could not read this file. Try pasting your resume text.'}
 finally{for(const id of ['drop','run','paste','demo','clear'])$(id).disabled=false;$('file').value=''}
}
drop.onclick=()=>$('file').click()
$('file').onchange=e=>read(e.target.files[0])
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')}
drop.ondragleave=()=>drop.classList.remove('over')
drop.ondrop=e=>{e.preventDefault();drop.ondragleave();read(e.dataTransfer.files[0])}
let current,filename='',records=[],account=null,cloud=false,view='editor',busy=false
const key='rolelens-v2'
const modal=html=>{$('content').innerHTML=html;if(!dialog.open)dialog.showModal()}
$('close').onclick=()=>dialog.close()
function local(){
 try{return JSON.parse(localStorage.getItem(key)||'null')||JSON.parse(localStorage.getItem('rolelens-v1')||'[]').map(r=>({...r,type:'report',id:crypto.randomUUID()}))}
 catch{return []}
}
function pref(k,v){try{if(v!==undefined)localStorage.setItem(k,v);return localStorage.getItem(k)}catch{return null}}
function notify(msg){$('notice').textContent=msg}
function syncLabel(){
 $('mode').textContent=cloud?'Account sync on':'Stored in this browser'
 $('profile').title=account?.email||'Storage settings'
}
records=local();syncLabel()
const endpoint='/api/workspace'
async function connect(){
 try{
 const res=await fetch(endpoint)
 if(!res.ok)return
 const a=await res.json()
 if(!Array.isArray(a.data))return
 account=a
 if(pref('rl-sync')==='yes'&&!busy){cloud=true;records=a.data;syncLabel();refresh()}
 }catch{ /* Static builds retain browser-only storage. */ }
}
async function persist(next){
 if(busy)return false
 busy=true
 try{
 if(cloud){
 const res=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:account.version,data:next})})
 if(res.status===409)throw Error('Another tab changed the workspace. Reload before saving.')
 if(!res.ok)throw Error('Sync failed. Check your connection or remove older records.')
 account.version=(await res.json()).version;account.data=next
 }else localStorage.setItem(key,JSON.stringify(next))
 records=next;return true
 }catch(e){modal('<h2>Changes not saved</h2><p>'+escape(e.message)+'</p>');return false}
 finally{busy=false}
}
$('profile').onclick=()=>{
 modal('<h2>Account & storage</h2><p>'+(account?escape(account.email||'Signed in with ChatGPT'):'Browser workspace · account sync unavailable')+'</p><p>Analysis runs on this device. Saved items include reports, resume text and job descriptions. Browser storage and your private account are separate. Switching does not transfer items.</p>'+(account?'<button id="switch" class="primary">'+(cloud?'Use browser storage':'Use account storage')+'</button><p><a href="/signout-with-chatgpt" target="_top">Sign out</a></p>':'<button id="retry">Check connection</button>'))
 if(account)$('switch').onclick=()=>{if(busy)return;cloud=!cloud;pref('rl-sync',cloud?'yes':'no');records=cloud?account.data:local();syncLabel();dialog.close();$('clear').click();dashboard()}
 else $('retry').onclick=async()=>{await connect();$('profile').click()}
}
document.body.classList.toggle('dark',pref('rl-dark')==='yes')
$('theme').onclick=()=>pref('rl-dark',document.body.classList.toggle('dark')?'yes':'no')
function page(id,nav){
 view=nav
 for(const k of ['workspace','editor','report'])$(k).hidden=k!==id
 for(const k of ['dashboard','new','history','library'])$(k).classList.toggle('active',k===nav)
 notify('');window.scrollTo(0,0)
}
function editor(){page('editor','new')}
$('new').onclick=$('back').onclick=editor
const items=t=>records.filter(r=>r.type===t)
const reports=()=>items('report')
const ring=(v,label,color)=>`<div class="metric"><div class="dial" style="--fill:${v}%;--tone:${color}"><b>${v}%</b></div><strong>${label}</strong></div>`
const chips=(xs,kind='')=>xs.length?xs.map(t=>'<span class="pill '+kind+'">'+escape(t)+'</span>').join(''):'<p>None detected</p>'
function meter(name,value,max,detail){
 return `<div class="meter"><strong>${escape(name)}</strong><b>${value===null?'Excluded':Number(value.toFixed(1))+' / '+max}</b><progress max="${max}" value="${value||0}"></progress><p>${escape(detail)}</p></div>`
}
function show(r,saved=false,example=false){
 current=r;page('report',saved?'history':'new')
 $('save').hidden=saved||example
 $('result').innerHTML=`
 <article class="summary"><div><small>${example?'SAMPLE REPORT':r.score>=80?'STRONG MATCH':r.score>=55?'PARTIAL MATCH':'LIMITED MATCH'}</small><h1>${escape(r.title)}</h1><p>${[r.company,r.filename,r.date].filter(Boolean).map(escape).join(' · ')}</p><p>${r.found.length} matched skills · ${r.coverage}% keyword coverage</p></div>
 <div class="rings">${ring(r.score,'Job match','#ac9aff')}${ring(r.ats,'ATS readiness','#63eac0')}</div></article>
 <div class="panels"><article><h2>Match breakdown</h2>${r.parts?r.parts.map(([n,w,v,d])=>meter(n,v===null?null:v*w,w,d)).join(''):'<p>Legacy report using the original two-factor score.</p>'}<p>Excluded weights are redistributed proportionally.</p></article>
 <article><h2>ATS audit</h2>${r.checks.map(([n,v,w,d])=>typeof v==='boolean'?meter(n,v?20:0,20,w):meter(n,v,w,v===w?'Check passed':d)).join('')}</article></div>
 <article><h2>Skills and priorities</h2><h3>Matched</h3>${chips(r.found)}
 <h3>Core gaps · High priority</h3>${chips(r.gaps,'gap')}<p>These skills appear outside the preferred section. Show relevant work where you have evidence.</p>
 <h3>Preferred gaps · Medium priority</h3>${chips(r.preferred,'gap')}<p>These can differentiate your application after you address the core requirements.</p>
 <details><summary>All detected resume skills</summary>${chips(r.available||r.found)}</details></article>
 <article><h2>Keyword coverage · ${r.coverage}%</h2><h3>Present</h3>${chips(r.common||[])}<h3>Missing</h3>${chips(r.absent,'gap')}</article>
 <div class="panels"><article><h2>Strengths</h2><p>${r.found.length?'Your resume shows '+escape(r.found.slice(0,5).join(', '))+'.':'No shared skills detected.'}</p>${r.checks.filter(([,v,w])=>v===w||v===true).map(([n])=>'<p>✓ '+escape(n)+'</p>').join('')}</article>
 <article><h2>What to improve</h2><p>${r.gaps.length?'Add evidence of '+escape(r.gaps.slice(0,3).join(', '))+' only if accurate.':'Tie your most relevant skills to concrete outcomes.'}</p>${r.checks.filter(([,v,w])=>v<w||v===false).map(c=>'<p>'+escape(c[3]||c[2])+'</p>').join('')}</article></div>
 <article><h2>Bullet editor</h2><p>Replace bracketed prompts with verified facts before copying.</p>
 ${(r.edits?.length?r.edits:[['Write a new bullet','[Action] using '+(r.found[0]||'[skill]')+' to [task], resulting in [verified outcome].']]).map(([a,b],i)=>`<p>${escape(a)}</p><textarea aria-label="Edit suggestion ${i+1}">${escape(b)}</textarea><button class="copy">Copy edit</button>`).join('')}</article>`
 document.querySelectorAll('.copy').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.previousElementSibling.value);b.textContent='Copied'}catch{b.previousElementSibling.select();b.textContent='Selected for copying'}})
}
$('sample').onclick=()=>{
 const old=[cv.value,jd.value,role.value,$('company').value,filename,cv.hidden]
 $('demo').click();show({...analyze(cv.value,jd.value),title:role.value,company:$('company').value},false,true)
 ;[cv.value,jd.value,role.value,$('company').value,filename]=old;switchMode(!old[5]);jd.oninput()
}
const make=(type,data)=>({id:crypto.randomUUID(),date:new Date().toLocaleDateString(),type,...data})
function inputs(){
 const title=role.value.trim()||'Untitled role',company=$('company').value.trim()
 return [make('resume',{title:filename||'Pasted resume',text:cv.value}),make('job',{title,company,text:jd.value})]
}
$('run').onclick=async()=>{
 if(busy)return
 if(cv.value.trim().length<20||jd.value.trim().length<20){$('error').textContent='Add at least 20 characters each for your resume and job description.';return}
 $('error').textContent=''
 const [a,b]=inputs()
 const r=make('report',{...analyze(a.text,b.text),title:b.title,company:b.company,filename:a.title})
 show(r)
 const docs=[a,b].filter(d=>!records.some(x=>x.type===d.type&&x.text===d.text&&x.title===d.title&&x.company===d.company))
 if(await persist([r,...docs,...records])){if(current===r){$('save').hidden=true;notify('Saved to history · '+$('mode').textContent)}}
}
$('save').onclick=async()=>{if(await persist([current,...records])){$('save').hidden=true;notify('Saved to history')}}
$('print').onclick=()=>window.print()
$('help').onclick=()=>modal('<h2>How scoring works</h2><p>Skills 40%, experience 20%, keywords 15%, education 10% and TF-IDF text similarity 15%. Missing requirements are excluded. Core and preferred skills split the skills score 85/15 when both are present.</p><p>ATS readiness estimates section structure, contact details, action verbs, metrics and text readability. It cannot predict hiring decisions or inspect visual formatting.</p>')
function list(root,rows){
 root.replaceChildren()
 if(!rows.length){root.innerHTML='<p>No items here yet.</p>';return}
 for(const r of rows){
 const row=document.createElement('div')
 row.className='row'
 row.innerHTML=`<button class="record"><span>${escape(r.title)}<small>${escape([r.company,r.date].filter(Boolean).join(' · '))}</small></span><b>${r.type==='report'?r.score+'%':'Reuse'}</b></button><button class="delete">Delete</button>`
 row.firstElementChild.onclick=()=>{
 dialog.close()
 if(r.type==='report')show(r,true)
 else{
 editor()
 if(r.type==='resume'){cv.value=r.text;filename=r.title;switchMode(true)}
 else{role.value=r.title;$('company').value=r.company;jd.value=r.text;jd.oninput()}
 }
 }
 row.lastElementChild.onclick=async e=>{
 if(e.target.textContent==='Delete'){e.target.textContent='Confirm delete';return}
 if(await persist(records.filter(x=>x.id!==r.id))){row.remove();if(!dialog.open)refresh()}
 }
 root.append(row)
 }
}
function reuse(type){
 modal('<h2>Choose a '+(type==='job'?'job':'resume')+'</h2><div id="choices"></div>')
 list($('choices'),items(type))
}
$('usecv').onclick=()=>reuse('resume')
$('usejd').onclick=()=>reuse('job')
function dashboard(){
 page('workspace','dashboard')
 const all=reports(),avg=all.length?Math.round(all.reduce((s,r)=>s+r.score,0)/all.length)+'%':'—'
 $('workspace').innerHTML=`<div class="intro"><div><small>OVERVIEW</small><h1>Your dashboard</h1><p>${escape($('mode').textContent)}</p></div><button class="primary" id="start">New analysis</button></div>
 <div class="stats">${[['Analyses',all.length],['Resumes',items('resume').length],['Jobs',items('job').length],['Average match',avg],['Best match',all.length?Math.max(...all.map(r=>r.score))+'%':'—']].map(([k,v])=>'<article>'+k+'<h2>'+v+'</h2></article>').join('')}</div>
 <article><h2>Recent reports</h2><div id="recent"></div></article>`
 $('start').onclick=editor;list($('recent'),all.slice(0,5))
 if(!all.length)$('recent').innerHTML='<p>Analyze your first role to see score trends and saved reports.</p>'
}
$('dashboard').onclick=dashboard
function library(){
 page('workspace','library')
 $('workspace').innerHTML='<div class="intro"><div><h1>Library</h1><p>Reuse text from previous analyses or save your current inputs separately.</p></div></div><div class="panels">'+['resume','job'].map(t=>'<article><h2>'+(t==='resume'?'Resumes':'Jobs')+'<button id="add'+t+'">Save current</button></h2><div id="'+t+'"></div></article>').join('')+'</div>'
 for(const [i,t] of ['resume','job'].entries()){
 list($(t),items(t))
 $('add'+t).onclick=async()=>{
 const r=inputs()[i]
 if(r.text.trim().length<20){editor();$('error').textContent='Enter your '+t+' in the analyzer before saving.';return}
 if(await persist([r,...records]))library()
 }
 }
}
$('library').onclick=library
function historyPage(){
 page('workspace','history')
 const all=reports()
 $('workspace').innerHTML=`<div class="intro"><h1>History</h1><button id="compare" class="primary">Compare reports</button></div><article><div class="target"><input id="search" aria-label="Search history" placeholder="Search roles, companies or files"><select id="sort" aria-label="Sort reports"><option>Newest first</option><option>Highest match</option><option>Highest ATS</option></select></div><div id="rows"></div></article>`
 function filter(){
 const filtered=all.filter(r=>[r.title,r.filename,r.company].join(' ').toLowerCase().includes($('search').value.toLowerCase()))
 const k=['','score','ats'][$('sort').selectedIndex]
 list($('rows'),k?filtered.sort((a,b)=>b[k]-a[k]):filtered)
 }
 $('sort').onchange=$('search').oninput=filter;filter()
 $('compare').onclick=()=>{
 if(all.length<2){modal('<p>Run at least two analyses to compare reports.</p>');return}
 const options=all.map((r,i)=>'<option value="'+i+'">'+escape(r.title)+' · '+r.score+'% · '+escape(r.date)+'</option>').join('')
 modal('<h2>Compare reports</h2><select aria-label="First report" id="a">'+options+'</select><select aria-label="Second report" id="b">'+options+'</select><div id="difference"></div>')
 $('b').selectedIndex=1
 function diff(){
 const a=all[$('a').value],b=all[$('b').value]
 $('difference').innerHTML=[['Job match','score'],['ATS','ats'],['Keywords','coverage']].map(([label,k])=>'<p>'+label+' · '+a[k]+'% vs '+b[k]+'%</p>').join('')+'<h3>Only in the first match</h3>'+chips(a.found.filter(x=>!b.found.includes(x)))+'<h3>Only in the second match</h3>'+chips(b.found.filter(x=>!a.found.includes(x)))
 }
 $('a').onchange=$('b').onchange=diff;diff()
 }
}
$('history').onclick=historyPage
function refresh(){({history:historyPage,library,dashboard})[view]?.()}
editor();connect()
