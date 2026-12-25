import worker from './worker.js'
import test from 'node:test'
import assert from 'node:assert/strict'
const files=new Map()
const env={BUCKET:{
 async get(key){return files.get(key)},
 async put(key,s,{onlyIf}){
 const old=files.get(key)
 if(onlyIf.etagMatches!==old?.etag)return null
 const file={etag:crypto.randomUUID(),json:()=>JSON.parse(s)}
 files.set(key,file);return file
 }
}}
function request(user,data,origin='https://role.test'){
 const headers={'Content-Type':'application/json',origin}
 if(user)headers['oai-authenticated-user-id']=user
 return worker.fetch(new Request('https://role.test/api/workspace',{headers,method:data?'PUT':'GET',body:JSON.stringify(data)}),env)
}
test('isolate workspaces and reject stale or foreign writes',async()=>{
 const body={version:'',data:[{title:'Test'}]}
 assert.equal((await request()).status,401)
 assert.equal((await request('alice',body,'https://outside.test')).status,403)
 assert.equal((await request('alice',body)).status,200)
 assert.deepEqual((await (await request('bob')).json()).data,[])
 assert.deepEqual((await (await request('alice')).json()).data,body.data)
 assert.equal((await request('alice',body)).status,409)
})
test('reject invalid workspace payloads without overwriting saved data',async()=>{
 const user='editor'
 const saved={version:'',data:[{title:'Keep'}]}
 const {version}=await (await request(user,saved)).json()
 for(const raw of ['null','{', '{"data":{},"version":""}']){
   const res=await worker.fetch(new Request('https://role.test/api/workspace',{
     method:'PUT',body:raw,headers:{origin:'https://role.test','content-type':'application/json','oai-authenticated-user-id':user}
   }),env)
   assert.equal(res.status,400)
 }
 const updated=await request(user,{version,data:[]})
 assert.equal(updated.status,200)
})

test('reject oversized streamed bodies before reading the complete upload',async()=>{
 const user='oversize'
 const initial={version:'',data:[{title:'Keep'}]}
 const {version}=await (await request(user,initial)).json()
 let cancelled=false, reads=0
 const stream=new ReadableStream({
   pull(controller){
     reads++
     controller.enqueue(new Uint8Array(1_000_000).fill(97))
     if(reads===10)controller.close()
   },
   cancel(){cancelled=true},
 })
 const res=await worker.fetch(new Request('https://role.test/api/workspace',{
   method:'PUT',body:stream,duplex:'half',
   headers:{origin:'https://role.test','content-type':'application/json','oai-authenticated-user-id':user},
 }),env)
 assert.equal(res.status,413)
 assert.equal(cancelled,true)
 assert.ok(reads<10)
 const after=await (await request(user)).json()
 assert.equal(after.version,version)
 assert.deepEqual(after.data,initial.data)
})
test('decode split UTF-8 chunks and apply the same character limit',async()=>{
 const user='unicode'
 const data=[{title:'Résumé 🎓 漢字'}]
 const bytes=new TextEncoder().encode(JSON.stringify({version:'',data}))
 let i=0
 const stream=new ReadableStream({
   pull(controller){
     if(i===bytes.length)controller.close()
     else controller.enqueue(bytes.slice(i,++i))
   },
 })
 const res=await worker.fetch(new Request('https://role.test/api/workspace',{
   method:'PUT',body:stream,duplex:'half',
   headers:{origin:'https://role.test','content-type':'application/json','oai-authenticated-user-id':user},
 }),env)
 assert.equal(res.status,200)
 assert.deepEqual((await (await request(user)).json()).data,data)
})
test('enforce the exact JSON character limit including non-ASCII content',async()=>{
 const user='boundary'
 const prefix='{"version":"","data":["', suffix='"]}'
 const raw=prefix+'漢'.repeat(4_000_000-prefix.length-suffix.length)+suffix
 const headers={origin:'https://role.test','content-type':'application/json','oai-authenticated-user-id':user}
 const res=await worker.fetch(new Request('https://role.test/api/workspace',{method:'PUT',body:raw,headers}),env)
 assert.equal(res.status,200)
 const tooLarge=await worker.fetch(new Request('https://role.test/api/workspace',{method:'PUT',body:raw+' ',headers}),env)
 assert.equal(tooLarge.status,413)
})
