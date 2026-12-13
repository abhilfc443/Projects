import {createIcons,History,CircleHelp,WandSparkles,FileUser,BriefcaseBusiness,ShieldCheck,ScanLine,X} from 'lucide'
import {unzipSync,strFromU8} from 'fflate'
import {analyze} from './engine.js'
createIcons({icons:{History,CircleHelp,WandSparkles,FileUser,BriefcaseBusiness,ShieldCheck,ScanLine,X}})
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
 role.value='Frontend Engineer'
 cv.value='Sam Chen · sam@example.org\n\nEXPERIENCE\nBuilt React dashboards with JavaScript, HTML and CSS for 800 users. Reduced page load time by 32%. Collaborated with design using Figma and Git.\n\nEDUCATION\nBSc Computer Science'
 jd.value='Build accessible dashboards with React, TypeScript, HTML and CSS. Collaborate with design using Figma. Required skills include JavaScript, Git and testing. Preferred skills include Next.js and AWS.'
 jd.oninput();$('error').textContent=''
}
$('clear').onclick=()=>{cv.value=jd.value=role.value=$('error').textContent='';jd.oninput();switchMode(false)}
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
 lines.push(text.items.map(i=>i.str).join(' '))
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
 cv.value=text;switchMode(true);$('error').textContent=''
 }catch(e){$('error').textContent=/^(Choose|Use )/.test(e.message)?e.message:'Could not read this file. Try pasting your resume text.'}
 finally{for(const id of ['drop','run','paste','demo','clear'])$(id).disabled=false;$('file').value=''}
}
drop.onclick=()=>$('file').click()
$('file').onchange=e=>read(e.target.files[0])
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')}
drop.ondragleave=()=>drop.classList.remove('over')
drop.ondrop=e=>{e.preventDefault();drop.ondragleave();read(e.dataTransfer.files[0])}
let current
function show(r,saved=false){
 current=r
 $('editor').hidden=true;$('report').hidden=false;$('save').hidden=saved
 const chips=(list,kind='')=>list.map(t=>'<span class="pill '+kind+'">'+escape(t)+'</span>').join('')||'None detected'
 $('result').innerHTML=`
 <h1>${escape(r.title)}</h1>
 <div class="panels"><article><h2>Job match</h2><div class="score">${r.score}%</div>
 <p>${r.coverage}% keyword coverage · ${r.found.length} skills matched</p>
 <p>Skill coverage counts for 70% and keyword overlap for 30%. With no recognized skills, only keywords count.</p></article>
 <article><h2>ATS readiness</h2><div class="score">${r.ats}%</div><p>Five text checks worth 20 points each. Employer screening systems vary.</p>
 ${r.checks.map(([name,ok])=>'<p>'+(ok?'✓ ':'○ ')+name+'</p>').join('')}</article></div>
 <article><h2>Skills in both documents</h2>${chips(r.found)}
 <h3>Other skills mentioned in the role</h3>${chips(r.gaps,'gap')}
 <h3>Preferred skills missing</h3>${chips(r.preferred,'gap')}
 <h3>Posting terms missing from your resume</h3>${chips(r.absent,'gap')}</article>
 <article><h2>Next edits</h2>
 ${r.gaps.length?'<p>If you have used '+escape(r.gaps.slice(0,3).join(', '))+', describe a real project that demonstrates that experience.</p>':''}
 ${r.checks.filter(c=>!c[1]).map(c=>'<p>'+c[2]+'</p>').join('')}
 <p>Choose a bullet about ${escape(r.found[0]||'your most relevant project')}. Describe what you changed, how you did it and who benefited. Keep only claims you can verify.</p></article>`
 window.scrollTo(0,0)
}
$('run').onclick=()=>{
 if(cv.value.trim().length<20||jd.value.trim().length<20){$('error').textContent='Add at least 20 characters each for your resume and job description.';return}
 $('error').textContent=''
 show({...analyze(cv.value,jd.value),title:role.value.trim()||'Match report',date:new Date().toLocaleDateString()})
}
$('back').onclick=()=>{$('editor').hidden=false;$('report').hidden=true;window.scrollTo(0,0)}
$('print').onclick=()=>window.print()
const modal=html=>{$('content').innerHTML=html;if(!dialog.open)dialog.showModal()}
$('close').onclick=()=>dialog.close()
$('help').onclick=()=>modal('<h2>Scoring guide</h2><p>Job match combines recognized skill coverage (70%) and the share of distinct job keywords found in your resume (30%). Without recognized skills, keywords count for the whole score.</p><p>ATS readiness checks email, section labels, action verbs and measurable results. These are text heuristics. They cannot predict hiring decisions or evaluate visual formatting.</p><p>Analysis runs in your browser. Only reports you save are kept on this device, including job titles, skill lists and missing terms.</p>')
const key='rolelens-v1'
function reports(){return JSON.parse(localStorage.getItem(key)||'[]')}
$('save').onclick=()=>{
 try{localStorage.setItem(key,JSON.stringify([current,...reports()].slice(0,30)));$('save').hidden=true;modal('<h2>Report saved</h2><p>Open History in this browser to return to it.</p>')}
 catch{modal('<p>Storage unavailable. Print your report to keep a copy.</p>')}
}
$('history').onclick=()=>{
 try{
 const list=reports()
 modal('<h2>History</h2><p>Up to 30 saved reports in this browser.</p>'+(list.length?'':'<p>No saved reports yet.</p>'))
 list.forEach((r,i)=>{
 const row=document.createElement('div');row.className='row'
 const open=document.createElement('button');open.textContent=r.title+' · '+r.score+'% · '+r.date
 open.onclick=()=>{dialog.close();show(r,true)}
 const del=document.createElement('button');del.textContent='Delete'
 del.onclick=()=>{list.splice(i,1);localStorage.setItem(key,JSON.stringify(list));$('history').click()}
 row.append(open,del);$('content').append(row)
 })
 }catch{modal('<p>History is unavailable in this browser.</p>')}
}
