import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { MediaDesk, mediaWorker } from '../media-engine/worker.mjs'

const root = 'https://studio.example.test'
const artwork = await readFile(new URL('../public/media-engine/art/return-signal.webp',import.meta.url))
const sample = artwork.toString('base64')
const request = (route, body) => new Request(root + '/api/media/' + route, body === undefined ? {} : {
  method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),
})
class Storage {
  values = new Map()
  waiting = Promise.resolve()
  async get(key) { return structuredClone(this.values.get(key)) }
  async put(key,value) { this.values.set(key,structuredClone(value)) }
  async list({prefix,limit} = {}) {
    return new Map([...this.values].filter(([key]) => !prefix || key.startsWith(prefix)).slice(0,limit))
  }
  transaction(fn) {
    const result = this.waiting.then(() => fn(this))
    this.waiting = result.catch(() => {})
    return result
  }
  async setAlarm(time) { this.alarm = time }
}
class Media {
  values = new Map()
  async put(key,value,metadata) { this.values.set(key,{value,...metadata}) }
  async head(key) {
    const row = this.values.get(key)
    if (row) return {...row,size:row.value.length}
  }
  async get(key) {
    const row = await this.head(key)
    if (row) return {...row,body:new Response(row.value).body}
  }
}
const makeDesk = overrides => {
  const storage = new Storage()
  const env = {
    MEDIA:new Media(),MEDIA_TOKEN:'a-real-workspace-test-token',MEDIA_SIGNING_KEY:'a-distinct-test-signing-key',
    MEDIA_WORKSPACE:'gencreator',MEDIA_PUBLIC_ORIGIN:root,MEDIA_IMAGE_ENABLED:'true',MEDIA_MAX_MICRO_USD:'4600',
    MEDIA_ENABLE_UNTIL:new Date(Date.now()+600_000).toISOString(),AI:{run:async()=>({image:sample})},...overrides,
  }
  const desk = new MediaDesk({storage,id:'workspace-test'},env)
  env.MEDIA_DESK = {idFromName:name=>name,get:()=>desk}
  return {desk,env,storage}
}
const batch = overrides => ({
  id:crypto.randomUUID(),collection:'signal',packId:'launch',title:'Test still',count:1,revision:1,model:'image',prompt:'A copper aperture at dawn',...overrides,
})
const data = async (desk, route, payload, status = 200) => {
  const response = await desk.fetch(request(route,payload))
  const body = await response.json()
  assert.equal(response.status,status,JSON.stringify(body))
  return body
}

test('anonymous mutations and private asset reads are denied', async () => {
  const {env} = makeDesk()
  const runtime = mediaWorker({'index.html':{text:'studio',type:'text/html'}})
  assert.equal((await runtime.fetch(request('state'),env)).status,401)
  assert.equal((await runtime.fetch(request('jobs',batch()),env)).status,401)
  assert.equal((await runtime.fetch(request('asset/' + crypto.randomUUID()),env)).status,401)
  assert.equal((await runtime.fetch(new Request(root+'/'),env)).headers.get('content-security-policy').includes("frame-ancestors 'none'"),true)
  const response = await runtime.fetch(new Request(root+'/api/media/state',{headers:{authorization:'Bearer '+env.MEDIA_TOKEN}}),env)
  assert.equal(response.status,200)
})

test('concurrent admission is atomic and replay is idempotent', async () => {
  const {desk} = makeDesk({MEDIA_MAX_MICRO_USD:'2300'})
  const job = batch()
  const results = await Promise.all([desk.fetch(request('jobs',job)),desk.fetch(request('jobs',batch()))])
  assert.deepEqual(results.map(item=>item.status),[202,409])
  const replay = await data(desk,'jobs',job)
  assert.equal(replay.id,job.id)
  await data(desk,'jobs',{...job,prompt:'different'},409)
  assert.equal((await data(desk,'state')).usage.reservedMicroUsd,2300)
})

test('expired policy and missing or cross-collection character approvals stop submission', async () => {
  const expired = makeDesk({MEDIA_ENABLE_UNTIL:'2020-01-01T00:00:00Z'}).desk
  await data(expired,'jobs',batch(),409)
  const {desk,storage,env} = makeDesk()
  await data(desk,'jobs',batch({packId:'character'}),422)
  const image = await desk.storeAsset(artwork,{kind:'image',title:'Reference',collection:'mythic',rights:'commercial-permitted'})
  await storage.put('asset:'+image.id,image)
  await data(desk,'review',{id:image.id,digest:image.sha256,state:'selected'})
  await data(desk,'jobs',batch({reference:image.id}),422)
  const queued = await data(desk,'jobs',batch(),202)
  env.MEDIA_ENABLE_UNTIL = '2020-01-01T00:00:00Z'
  await desk.alarm()
  const state = await data(desk,'state')
  assert.equal(state.jobs.find(job=>job.id===queued.id).outcomes[0].state,'failed')
  assert.equal(state.usage.reservedMicroUsd,0)
})

test('provider failure charges the committed ceiling once and produces no asset', async () => {
  let calls = 0
  const {desk} = makeDesk({AI:{run:async()=>{calls++;throw Error('Provider unavailable')}}})
  await data(desk,'jobs',batch(),202)
  await desk.alarm()
  await desk.alarm()
  const state = await data(desk,'state')
  assert.equal(calls,1)
  assert.equal(state.jobs[0].outcomes[0].state,'failed')
  assert.equal(state.assets.length,0)
  assert.equal(state.usage.committedMicroUsd,2300)
  assert.equal(state.usage.costPerAcceptedUpperMicroUsd,null)
})

test('canceling a queued batch releases its reservation without a provider call', async () => {
  let calls = 0
  const {desk} = makeDesk({AI:{run:async()=>{calls++;return {image:sample}}}})
  const queued = await data(desk,'jobs',batch({count:2}),202)
  await data(desk,'cancel',{id:queued.id})
  await desk.alarm()
  const state = await data(desk,'state')
  assert.equal(calls,0)
  assert.equal(state.jobs[0].state,'Canceled')
  assert.equal(state.usage.reservedMicroUsd,0)
  assert.equal(state.usage.committedMicroUsd,0)
})

test('approval, cost per accepted asset, signed delivery and revocation bind to the same digest', async () => {
  const {desk,env} = makeDesk()
  await data(desk,'jobs',batch(),202)
  await desk.alarm()
  const state = await data(desk,'state')
  const asset = state.assets[0]
  assert.equal(asset.bytes,artwork.byteLength)
  assert.equal(asset.width,1536)
  assert.ok([...env.MEDIA.values.keys()].some(key=>key.endsWith('.vis.provenance.json')))
  await data(desk,'delivery',{id:asset.id},409)
  await data(desk,'review',{id:asset.id,digest:'0'.repeat(64),state:'selected'},409)
  await data(desk,'review',{id:asset.id,digest:asset.sha256,state:'selected'})
  await data(desk,'usage-record',{id:asset.id,digest:asset.sha256,target:'Launch email',format:'webp-square'},201)
  const delivery = await data(desk,'delivery',{id:asset.id})
  const received = await desk.fetch(new Request(delivery.url))
  assert.match(received.headers.get('content-disposition'),/^attachment;/)
  assert.deepEqual(Buffer.from(await received.arrayBuffer()),artwork)
  const changed = new URL(delivery.url); changed.searchParams.set('use','reference')
  assert.equal((await desk.fetch(new Request(changed))).status,403)
  assert.equal((await data(desk,'state')).usage.costPerAcceptedUpperMicroUsd,2300)
  assert.equal((await data(desk,'state')).usageRecords[0].target,'Launch email')
  await data(desk,'review',{id:asset.id,digest:asset.sha256,state:'changes'})
  assert.equal((await desk.fetch(new Request(delivery.url))).status,404)
  await data(desk,'usage-record',{id:asset.id,digest:asset.sha256,target:'Launch page',format:'original'},409)
})

test('an R2 integrity mismatch blocks private reads', async () => {
  const {desk,env} = makeDesk()
  await data(desk,'jobs',batch(),202)
  await desk.alarm()
  const asset = (await data(desk,'state')).assets[0]
  const key = [...env.MEDIA.values.keys()].find(item=>item.includes('/masters/'))
  env.MEDIA.values.get(key).customMetadata.sha256 = 'different'
  assert.equal((await desk.fetch(request('asset/'+asset.id))).status,409)
})

test('collection constraints and direction revisions are scoped and immutable', async () => {
  const {desk} = makeDesk()
  const id = crypto.randomUUID()
  await data(desk,'collections',{id,title:'Autumn collection',meta:'One material study for a launch',pack:'launch',constraints:'Use warm slate only'},201)
  const note = {collection:id,expected:0,text:'Keep the cup handle fully visible.',pack:'launch',constraints:['Use warm slate only']}
  await data(desk,'direction',note,201)
  await data(desk,'direction',{...note,text:'Replace previous note'},409)
  await data(desk,'jobs',batch({collection:id}),202)
  const state = await data(desk,'state')
  assert.equal(state.collections[0].constraints,'Use warm slate only')
  assert.equal(state.directions[id][0].text,note.text)
  assert.equal(state.directions[id][0].version,2)
})

test('an explicitly requested direction suggestion consumes a bounded allowance once per revision', async () => {
  let calls = 0
  const {desk} = makeDesk({MEDIA_DIRECTION_ENABLED:'true',AI:{run:async (_model,input)=>{
    calls++
    assert.equal(input.max_tokens,240)
    assert.match(input.messages[1].content,/rim lighting/)
    return {response:'Use a longer lens and keep the rim light on the silhouette.'}
  }}})
  await data(desk,'direction',{collection:'signal',expected:0,text:'Preserve rim lighting',pack:'character',constraints:['Keep warm oxide colors']},201)
  const body = {collection:'signal',version:2}
  const suggestion = await data(desk,'direction-suggestion',body)
  assert.equal(suggestion.state,'complete')
  assert.deepEqual(await data(desk,'direction-suggestion',body),suggestion)
  assert.equal(calls,1)
  assert.equal((await data(desk,'state')).usage.committedMicroUsd,4000)
  await data(desk,'jobs',batch(),409)
})

test('video cancellation calls the provider once and retains the committed bound', async t => {
  const {desk,storage} = makeDesk({MEDIA_HIGGS_KEY:'sandbox-key',MEDIA_HIGGS_MAX_MICRO_USD:'4000',MEDIA_HIGGS_CDN_HOSTS:'cdn.example.test'})
  const source = await desk.storeAsset(artwork,{kind:'image',title:'Reference',collection:'signal',rights:'commercial-permitted'})
  await storage.put('asset:'+source.id,source)
  await data(desk,'review',{id:source.id,digest:source.sha256,state:'selected'})
  const urls = []
  t.mock.method(globalThis,'fetch',async (url,options) => {
    const path = new URL(url).pathname
    urls.push([path,options.method])
    if (path === '/wan/v2.6/image-to-video') {
      const input = JSON.parse(options.body)
      assert.equal(new URL(input.image_url).searchParams.get('use'),'reference')
      return Response.json({request_id:'higgsfield-test-id'})
    }
    if (path.endsWith('/cancel')) return Response.json({})
    if (path.endsWith('/status')) return Response.json({status:'canceled'})
    return new Response(null,{status:404})
  })
  const job = await data(desk,'jobs',batch({model:'video',reference:source.id}),202)
  await desk.alarm()
  await data(desk,'cancel',{id:job.id})
  await desk.alarm()
  await desk.alarm()
  const result = await data(desk,'state')
  assert.equal(result.jobs[0].state,'Canceled')
  assert.equal(result.usage.committedMicroUsd,4000)
  assert.equal(urls.length,3)
})
