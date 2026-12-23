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
 const raw=await request.text()
 if(raw.length>4000000)return reply({},413)
 let body
 try{body=JSON.parse(raw)}catch{return reply({},400)}
 if(!body || !Array.isArray(body.data)||typeof body.version!=='string')return reply({},400)
 const file=await env.BUCKET.put(key,JSON.stringify(body.data),{onlyIf:body.version?{etagMatches:body.version}:{etagDoesNotMatch:'*'}})
 return file?reply({version:file.etag}):reply({},409)
 }
}
