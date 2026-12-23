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
