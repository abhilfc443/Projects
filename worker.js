const MAX_WORKSPACE_CHARS = 4_000_000

// Bound memory while preserving the existing UTF-16 character limit, including
// when a client omits Content-Length or splits a multibyte character across chunks.
async function readWorkspace(request) {
 const length = request.headers.get('content-length')
 if(length && Number(length)>MAX_WORKSPACE_CHARS*3)return null
 if(!request.body)return ''
 const reader=request.body.getReader()
 const decoder=new TextDecoder()
 let raw=''
 try {
   while(true){
     const {value,done}=await reader.read()
     if(done)break
     raw+=decoder.decode(value,{stream:true})
     if(raw.length>MAX_WORKSPACE_CHARS){
       await reader.cancel().catch(()=>{})
       return null
     }
   }
   raw+=decoder.decode()
   return raw.length>MAX_WORKSPACE_CHARS?null:raw
 } finally {
   reader.releaseLock()
 }
}

export default {
 async fetch(request,env){
 const url=new URL(request.url)
 if(url.pathname!='/api/workspace'){
 const item=assets[url.pathname==='/'?'index.html':url.pathname.slice(1)]
 if(!Array.isArray(item))return new Response('Not found',{status:404})
 return new Response(Uint8Array.from(atob(item[1]),c=>c.charCodeAt(0)),{headers:{'Content-Type':item[0],'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'}})
 }
 const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}})
 const owner=request.headers.get('oai-authenticated-user-id')
 if(!owner)return reply({error:'Sign in required'},401)
 if(!env.BUCKET)return reply({error:'Storage unavailable'},503)
 const key='workspaces/'+encodeURIComponent(owner)+'.json'
 if(request.method==='GET'){
 const file=await env.BUCKET.get(key)
 return reply({email:request.headers.get('oai-authenticated-user-email'),version:file?.etag||'',data:file?await file.json():[]})
 }
 if(request.method!=='PUT'||request.headers.get('origin')!==url.origin||request.headers.get('content-type')!=='application/json')return reply({},403)
 let raw
 try{raw=await readWorkspace(request)}catch{return reply({},400)}
 if(raw===null)return reply({},413)
 let body
 try{body=JSON.parse(raw)}catch{return reply({},400)}
 if(!body || !Array.isArray(body.data)||typeof body.version!=='string')return reply({},400)
 const file=await env.BUCKET.put(key,JSON.stringify(body.data),{onlyIf:body.version?{etagMatches:body.version}:{etagDoesNotMatch:'*'}})
 return file?reply({version:file.etag}):reply({},409)
 }
}
