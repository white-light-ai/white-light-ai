import assert from 'node:assert/strict'
import worker from '../scripts/worker.mjs'

const origin='https://whitelightai.pages.dev'
const records=new Map()
const env={INBOX:{async put(key,value){records.set(key,JSON.parse(value))}}}
const post=(kind,data,bindings=env,from=origin)=>worker.fetch(new Request(origin+'/api/'+kind,{
  method:'POST',headers:{Origin:from,Accept:'application/json','CF-Connecting-IP':'192.0.2.5'},
  body:new URLSearchParams(data)
}),bindings,{})
const application={
  name:'Example',email:'sample@example.invalid',focus:'Accessible design',
  work:'I redrew a dense bus schedule so a passenger could follow one route at a time.',
  decision:'I chose to repeat station names on each page so the last page works on its own.',
  token:crypto.randomUUID()
}
const idea={
  task:'Search local recordings',device:'Old phone',friction:'I can remember a phrase but have forgotten which recording it was in.',
  token:crypto.randomUUID(),email:'',unrecognised:'discard'
}
assert.equal((await worker.fetch(new Request(origin+'/api/ideas'),env,{})).status,405)
assert.equal((await post('join',application,env,'https://other.invalid')).status,403)
assert.equal((await post('ideas',{...idea,homepage:'bot'})).status,400)
assert.equal((await post('join',{...application,work:'A'.repeat(32769)})).status,413)
assert.equal((await post('join',{})).status,422)
for(const extra of [{link:'javascript:void(0)'},{email:'invalid'},{decision:application.work},{work:'x'.repeat(45)}]){
  assert.equal((await post('join',{...application,...extra})).status,422)
}
assert.equal((await post('ideas',idea,{})).status,503)
assert.equal((await post('join',application,{INBOX:{async put(){throw Error('offline')}}})).status,503)
assert.equal(records.size,0)
for(const [kind,fields] of [['join',application],['ideas',idea]]){
  const response=await post(kind,fields)
  assert.equal(response.status,201)
  assert.equal(response.headers.get('cache-control'),'no-store')
  const {reference}=await response.json()
  assert.match(reference,/^[0-9A-F]{12}$/)
  assert.equal((await (await post(kind,fields)).json()).reference,reference)
  const [key,record]=[...records.entries()].find(([k])=>k.startsWith(kind+'/'))
  assert.equal(key.split('/')[2].slice(0,12).toUpperCase(),reference)
  const {token,...expected}=fields
  if(kind==='ideas'){delete expected.email;delete expected.unrecognised}
  assert.deepEqual(record,{kind,reference,received:record.received,...expected})
  assert.equal((await worker.fetch(new Request(origin+'/api/'+key),env,{})).status,404)
}
assert.equal(records.size,2)
console.log('Verified both private forms, validation, delivery failures, retries and receipt contents.')
