import { budgetUntil, cancelMotion, checkMotion, directionCeilingMicroUsd, directionModel, generateStill, imageDimensions, mediaType, motionBytes, profiles, readBounded, submitMotion, suggestDirection } from './providers.mjs'

const encoder = new TextEncoder()
const fileTypes = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4' }
const idPattern = /^[\da-f-]{36}$/
const digestPattern = /^[\da-f]{64}$/
const collections = new Set(['signal', 'mythic', 'terracotta'])
const workflowPacks = new Set(['campaign','character','editorial','product','social','launch'])
const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } })
const message = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : ''
const assetKey = id => 'asset:' + id
const jobKey = id => 'job:' + id
const active = new Set(['queued', 'submitting', 'processing', 'canceling'])
const maxPolls = 80
const alarms = { next: 100, poll: 6_000, stale: 120_000 }
const hex = bytes => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('')
const hash = async bytes => hex(await crypto.subtle.digest('SHA-256', bytes))
const label = job => job.cancel ? 'Cancellation requested' : job.slots.find(slot => active.has(slot.state))?.state ?? (
  job.slots.some(slot => slot.state === 'failed') ? 'Completed with issues' : 'Complete'
)
const publicAsset = asset => Object.fromEntries(Object.entries(asset).filter(([field]) => field !== 'key'))
const publicJob = job => ({
  id: job.id, collection: job.collection, title: job.title, model: job.model.label, revision: job.revision,
  canceled: job.cancel, state: job.done ? (job.cancel ? 'Canceled' : label(job)) : label(job), done: job.done,
  committedMicroUsd: job.slots.filter(slot => slot.committed).length * job.model.maxMicroUsd,
  reservedMicroUsd: job.slots.filter(slot => slot.state === 'queued').length * job.model.maxMicroUsd,
  outcomes: job.slots.map(({ state, assetId, error, providerId }) => ({ state, assetId, error, providerId })),
  createdAt: job.createdAt,
})

async function safeEqual(left, right) {
  if (!left || !right || left.length > 512) return false
  const a = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(left)))
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(right)))
  let diff = 0
  for (let index = 0; index < a.length; index++) diff |= a[index] ^ b[index]
  return diff === 0
}

function publicOffers(env) {
  if (env.MEDIA_CHECKOUT_ENABLED !== 'true') return []
  return [['self',env.MEDIA_CHECKOUT_SELF],['studio',env.MEDIA_CHECKOUT_STUDIO],['hosted',env.MEDIA_CHECKOUT_HOSTED]].flatMap(([id, value]) => {
    try {
      const url = new URL(value)
      return url.origin === 'https://buy.stripe.com' && !url.username && !url.password && /^\/[a-z0-9_]+$/i.test(url.pathname)
        ? [{ id, url: url.href }] : []
    } catch { return [] }
  })
}

const staticHeaders = {
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob: https://res.cloudinary.com; media-src 'self' blob:; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'x-robots-tag': 'noindex, nofollow',
}
const sampleImages = new Set(['return-signal.webp','cartographer.webp','terracotta-mug.webp','mythic-phoenix.webp','mythic-selkie.webp','mythic-griffin.webp'])

export function mediaWorker(staticFiles = {}) {
  return {
    async fetch(request, env) {
      const url = new URL(request.url)
      const pathname = url.pathname
      if (pathname === '/health') return json({ service:'gencreator-media-engine', ok:true, operatorConfigured: Boolean(env.MEDIA_TOKEN), providerAccess: Boolean(env.MEDIA_TOKEN && budgetUntil(env) && Object.keys(profiles(env)).length) })
      if (pathname === '/api/media/config' && request.method === 'GET') return json({ operator: Boolean(env.MEDIA_TOKEN), checkout: publicOffers(env) })
      if (pathname.startsWith('/api/media/')) {
        if (!env.MEDIA_DESK) return json({ error:'Operator access unavailable.' }, 503)
        const authorization = request.headers.get('authorization')
        const publicDelivery = request.method === 'GET' && pathname === '/api/media/content' && Boolean(env.MEDIA_SIGNING_KEY)
        if (!publicDelivery && !(await safeEqual(authorization, env.MEDIA_TOKEN && 'Bearer ' + env.MEDIA_TOKEN))) return json({ error:'Unauthorized.' }, 401)
        const name = env.MEDIA_WORKSPACE || 'gencreator'
        return env.MEDIA_DESK.get(env.MEDIA_DESK.idFromName(name)).fetch(request)
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error:'Method not allowed.' }, 405)
      const file = pathname === '/' ? 'index.html' : pathname.slice(1)
      const asset = staticFiles[file]
      if (asset && typeof asset.text === 'string') return new Response(request.method === 'HEAD' ? null : asset.text, {
        headers: {...staticHeaders, 'content-type':asset.type,'cache-control':'public, max-age=300'},
      })
      if (file.startsWith('art/') && sampleImages.has(file.slice(4)) && env.MEDIA) {
        const object = request.method === 'HEAD' ? await env.MEDIA.head('gencreator-media-engine/preview/' + file) : await env.MEDIA.get('gencreator-media-engine/preview/' + file)
        if (object) return new Response(object.body ?? null, {
          headers: {...staticHeaders, 'content-type':'image/webp','content-length':String(object.size),'cache-control':'public, max-age=3600',etag:object.httpEtag},
        })
      }
      return json({ error:'Not found.' }, 404)
    },
  }
}

const usageDefault = { committedMicroUsd:0, reservedMicroUsd:0 }
const isApproved = asset => asset?.review?.state === 'selected' && asset.review.digest === asset.sha256 && asset.rights === 'commercial-permitted'

export class MediaDesk {
  constructor(state, env) {
    this.storage = state.storage
    this.env = env
    this.prefix = 'gencreator-media-engine/workspaces/' + state.id.toString() + '/'
  }

  async sign(asset, purpose, ttl) {
    if (!this.env.MEDIA_SIGNING_KEY || !this.env.MEDIA_PUBLIC_ORIGIN || !isApproved(asset)) throw new Error('Approved asset and delivery settings are required.')
    const expires = Math.floor(Date.now() / 1000) + ttl
    const query = new URLSearchParams({ id:asset.id, digest:asset.sha256, use:purpose, expires:String(expires) })
    const key = await crypto.subtle.importKey('raw', encoder.encode(this.env.MEDIA_SIGNING_KEY), {name:'HMAC',hash:'SHA-256'}, false, ['sign'])
    query.set('sig', hex(await crypto.subtle.sign('HMAC', key, encoder.encode(query))))
    return new URL('/api/media/content?' + query, this.env.MEDIA_PUBLIC_ORIGIN).href
  }

  async deliver(url) {
    if (!this.env.MEDIA_SIGNING_KEY) return json({ error:'Unavailable.' }, 404)
    const { id, digest, use, expires, sig } = Object.fromEntries(url.searchParams)
    if (!idPattern.test(id) || !digestPattern.test(digest) || !digestPattern.test(sig) ||
        !['delivery','reference'].includes(use) || !/^\d{10}$/.test(expires) || +expires <= Date.now() / 1000) return json({ error:'Link expired or invalid.' }, 403)
    const query = new URLSearchParams({id,digest,use,expires})
    const key = await crypto.subtle.importKey('raw', encoder.encode(this.env.MEDIA_SIGNING_KEY), {name:'HMAC',hash:'SHA-256'}, false, ['verify'])
    const signature = Uint8Array.from(sig.match(/../g), byte => Number.parseInt(byte, 16))
    if (!(await crypto.subtle.verify('HMAC', key, signature, encoder.encode(query)))) return json({ error:'Invalid link.' }, 403)
    const asset = await this.storage.get(assetKey(id))
    if (!isApproved(asset) || asset.sha256 !== digest) return json({ error:'Asset unavailable.' }, 404)
    return this.bytes(asset, use === 'delivery')
  }

  async bytes(asset, attachment = false) {
    if (!asset) return json({error:'Asset unavailable.'},404)
    const file = await this.env.MEDIA.get(asset.key)
    if (!file || file.customMetadata?.sha256 !== asset.sha256 || file.size !== asset.bytes) return json({error:'Asset storage integrity check failed.'},409)
    const headers = {'content-type':asset.mime,'content-length':String(file.size),'cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}
    if (attachment) headers['content-disposition'] = 'attachment; filename="' + asset.sha256.slice(0, 16) + '.' + fileTypes[asset.mime] + '"'
    return new Response(file.body, {headers})
  }

  async storeAsset(bytes, input) {
    const mime = mediaType(bytes)
    const kind = mime?.startsWith('image/') ? 'image' : 'video'
    const dimensions = kind === 'image' ? imageDimensions(bytes, mime) : null
    if (!mime || kind !== input.kind || bytes.length > (kind === 'image' ? 4_000_000 : 20_000_000) ||
        (kind === 'image' && (!dimensions || dimensions.some(value => value < 1 || value > 2048)))) throw new Error('Unsupported media type, size or dimensions.')
    const sha256 = await hash(bytes)
    const key = this.prefix + 'masters/' + sha256 + '.' + fileTypes[mime]
    await this.env.MEDIA.put(key, bytes, {httpMetadata:{contentType:mime},customMetadata:{sha256}})
    const check = await this.env.MEDIA.head(key)
    if (!check || check.size !== bytes.length || check.customMetadata?.sha256 !== sha256) throw new Error('Master could not be verified after ingestion.')
    const asset = {...input,id:crypto.randomUUID(),sha256,key,bytes:bytes.length,mime,width:dimensions?.[0],height:dimensions?.[1],
      createdAt:new Date().toISOString(),review:{state:'pending'}}
    await this.env.MEDIA.put(this.prefix + 'provenance/' + asset.id + '.vis.provenance.json', JSON.stringify({
      asset_id:asset.id, sha256, collection:asset.collection, model:asset.model, provider:asset.provider, provider_request_id:asset.providerId,
      prompt:asset.prompt, revision:asset.revision, reference_digest:asset.referenceDigest, rights:asset.rights, created_at:asset.createdAt,
    }), {httpMetadata:{contentType:'application/json'}})
    return asset
  }

  async state() {
    const [assets, jobs, ledger, projects, directions, usageRecords] = await Promise.all([
      this.storage.list({prefix:'asset:'}),this.storage.list({prefix:'job:'}),this.storage.get('usage'),
      this.storage.list({prefix:'collection:'}),this.storage.list({prefix:'direction:'}),
      this.storage.list({prefix:'usage-record:'}),
    ])
    const records = [...assets.values()].sort((a,b) => a.createdAt.localeCompare(b.createdAt))
    const current = [...jobs.values()].sort((a,b) => a.createdAt.localeCompare(b.createdAt))
    const costed = current.filter(job => job.slots.some(slot => slot.committed))
    const accepted = records.filter(asset => asset.jobId && isApproved(asset)).length
    const usage = ledger ?? usageDefault
    return json({
      assets:records.map(publicAsset),jobs:current.map(publicJob),
      collections:[...projects.values()].sort((a,b) => a.createdAt.localeCompare(b.createdAt)),
      directions:Object.fromEntries([...directions].map(([key,value]) => [key.slice('direction:'.length),value])),
      usageRecords:[...usageRecords.values()].sort((a,b) => a.at.localeCompare(b.at)),
      models:budgetUntil(this.env) ? profiles(this.env) : {},
      directionAssistant: Boolean(this.env.AI && this.env.MEDIA_DIRECTION_ENABLED === 'true' && budgetUntil(this.env)),
      usage:{...usage,currency:'USD',basis:'Reserved and committed upper bounds, pending invoice reconciliation',
        attempts:costed.reduce((sum, job) => sum + job.slots.filter(slot => slot.committed).length, 0),accepted,
        costPerAcceptedUpperMicroUsd:accepted ? Math.ceil(usage.committedMicroUsd / accepted) : null},
    })
  }

  async collectionExists(id) {
    return collections.has(id) || (idPattern.test(id) && Boolean(await this.storage.get('collection:' + id)))
  }

  async createCollection(input) {
    const title = message(input.title,70)
    const goal = message(input.meta,180)
    if (!idPattern.test(input.id) || !title || !goal || !workflowPacks.has(input.pack)) return json({error:'Name, brief and workflow are required.'},422)
    return this.storage.transaction(async tx => {
      const key = 'collection:' + input.id
      const previous = await tx.get(key)
      if (previous) return json(previous)
      if ((await tx.list({prefix:'collection:',limit:20})).size >= 20) return json({error:'Workspace collection limit reached.'},409)
      const project = {id:input.id,title,meta:goal,pack:input.pack,subtitle:'Production collection',constraints:message(input.constraints,500),createdAt:new Date().toISOString()}
      await tx.put(key,project)
      return json(project,201)
    })
  }

  async addDirection(input) {
    const text = message(input.text,1800)
    if (!text || !workflowPacks.has(input.pack) || !(await this.collectionExists(input.collection))) return json({error:'Invalid direction revision.'},422)
    return this.storage.transaction(async tx => {
      const key = 'direction:' + input.collection
      const revisions = await tx.get(key) ?? []
      if (input.expected !== revisions.length || revisions.length >= 30) return json({error:'Direction changed or reached its limit.'},409)
      const clipRef = value => typeof value === 'string' && /^[a-z0-9-]{1,100}$/i.test(value) ? value : null
      const revision = {text,frame:message(input.frame,80),frameId:clipRef(input.frameId),referenceId:clipRef(input.referenceId),pack:input.pack,constraints:Array.isArray(input.constraints)
        ? input.constraints.slice(0,6).map(value => message(value,500)).filter(Boolean) : [],createdAt:new Date().toISOString(),version:revisions.length+2}
      await tx.put(key,[...revisions,revision])
      return json(revision,201)
    })
  }

  async recordUse(input) {
    const target = message(input.target,160)
    const format = message(input.format,32)
    if (!idPattern.test(input.id) || !target || !['original','webp-square','webp-portrait','webp-story','webp-wide'].includes(format)) return json({error:'A target and supported export format are required.'},422)
    return this.storage.transaction(async tx => {
      const asset = await tx.get(assetKey(input.id))
      if (!isApproved(asset) || asset.sha256 !== input.digest || (format !== 'original' && asset.kind !== 'image')) return json({error:'Approval and commercial rights are required.'},409)
      if ((await tx.list({prefix:'usage-record:',limit:300})).size >= 300) return json({error:'Usage record limit reached.'},409)
      const record = {id:crypto.randomUUID(),assetId:asset.id,collection:asset.collection,digest:asset.sha256,target,format,at:new Date().toISOString()}
      await tx.put('usage-record:'+record.id,record)
      return json(record,201)
    })
  }

  async suggest(input) {
    if (!this.env.AI || this.env.MEDIA_DIRECTION_ENABLED !== 'true' || !(await this.collectionExists(input.collection))) return json({error:'Direction assistant is unavailable.'},409)
    const project = await this.storage.get('collection:' + input.collection)
    const key = 'direction:' + input.collection
    const claim = await this.storage.transaction(async tx => {
      const revisions = await tx.get(key) ?? []
      const revision = revisions.at(-1)
      if (!revision || input.version !== revision.version) return {error:'A current direction revision is required.'}
      if (revision.suggestion) return {existing:revision.suggestion}
      const policy = budgetUntil(this.env)
      const usage = await tx.get('usage') ?? {...usageDefault}
      if (!policy || usage.committedMicroUsd + usage.reservedMicroUsd + directionCeilingMicroUsd > policy.max) return {error:'Direction would exceed the budget.'}
      usage.committedMicroUsd += directionCeilingMicroUsd
      revision.suggestion = {state:'requested',model:directionModel}
      await tx.put('usage',usage)
      await tx.put(key,revisions)
      const excerpt = revisions.slice(-3).map(row => [row.text,...row.constraints].join('\n')).join('\n')
      const context = [project?.title,project?.meta,project?.constraints,revision.pack,revision.frame].filter(Boolean).join('\n')
      const bytes = encoder.encode(context + '\n' + excerpt)
      return {transcript:new TextDecoder().decode(bytes.slice(-4000))}
    })
    if (claim.error) return json({error:claim.error},409)
    if (claim.existing) return json(claim.existing)
    let suggestion
    try { suggestion = {state:'complete',model:directionModel,text:await suggestDirection(this.env,claim.transcript)} }
    catch { suggestion = {state:'failed',model:directionModel} }
    await this.storage.transaction(async tx => {
      const revisions = await tx.get(key)
      const revision = revisions.find(row => row.version === input.version)
      revision.suggestion = suggestion
      await tx.put(key,revisions)
    })
    return json(suggestion)
  }

  async enqueue(input) {
    const policy = budgetUntil(this.env)
    const model = profiles(this.env)[input.model]
    const count = input.count
    const prompt = message(input.prompt, 4000)
    if (!policy || !model?.model) return json({error:'Generation is disabled by the budget policy.'},409)
    if (!idPattern.test(input.id) || !(await this.collectionExists(input.collection)) || !workflowPacks.has(input.packId) || !Number.isInteger(count) || count < 1 || count > 3 ||
      !prompt || !Number.isSafeInteger(input.revision) || input.revision < 1) return json({error:'Invalid batch.'},422)
    const seed = Number.isInteger(input.seed) && input.seed >= 0 && input.seed < 2 ** 31 ? input.seed : null
    const requiresReference = input.packId === 'character' || input.packId === 'product'
    const canonical = JSON.stringify({collection:input.collection,model:input.model,count,prompt,seed,
      reference:input.reference || null,packId:input.packId,revision:input.revision})
    const fingerprint = await hash(encoder.encode(canonical))
    const result = await this.storage.transaction(async tx => {
      const previous = await tx.get(jobKey(input.id))
      if (previous) return previous.fingerprint === fingerprint ? json(publicJob(previous)) : json({error:'Batch ID already belongs to another request.'},409)
      if ((await tx.list({prefix:'job:',limit:100})).size >= 100 || (await tx.list({prefix:'asset:',limit:200})).size >= 200) return json({error:'Workspace is at capacity.'},409)
      const reference = input.reference && idPattern.test(input.reference) ? await tx.get(assetKey(input.reference)) : null
      if ((input.reference || requiresReference) && !model.references) return json({error:'This draft model does not use reference images.'},422)
      if ((input.reference || model.kind === 'video' || requiresReference) &&
          (!isApproved(reference) || reference.kind !== 'image' || reference.collection !== input.collection)) return json({error:'Select an approved reference from this collection.'},422)
      const usage = await tx.get('usage') ?? {...usageDefault}
      const estimate = count * model.maxMicroUsd
      if (usage.committedMicroUsd + usage.reservedMicroUsd + estimate > policy.max) return json({error:'Workspace budget exceeded.'},409)
      const job = {id:input.id, fingerprint,collection:input.collection,packId:input.packId,title:message(input.title,80) || 'Untitled batch',model,
        referenceId:reference?.id,referenceDigest:reference?.sha256,revision:input.revision,prompt,cancel:false,done:false,
        deadline:policy.deadline,createdAt:new Date().toISOString(),
        slots:Array.from({length:count}, (_,index) => ({state:'queued',seed:seed === null ? crypto.getRandomValues(new Uint32Array(1))[0] >>> 1 : (seed + index) % 2 ** 31}))}
      usage.reservedMicroUsd += estimate
      await tx.put(jobKey(job.id),job)
      await tx.put('usage',usage)
      await tx.setAlarm(Date.now() + alarms.next)
      return json(publicJob(job),202)
    })
    return result
  }

  async fetch(request) {
    const url = new URL(request.url)
    const method = request.method
    const route = url.pathname.slice('/api/media/'.length)
    try {
      if (route === 'content' && method === 'GET') return await this.deliver(url)
      if (route === 'state' && method === 'GET') return await this.state()
      if (route.startsWith('asset/') && method === 'GET') return await this.bytes(await this.storage.get(assetKey(route.slice(6))))
      if (route === 'import' && method === 'POST') {
        const raw = await readBounded(request.body, 4_020_000)
        const data = await new Response(raw,{headers:{'content-type':request.headers.get('content-type') ?? ''}}).formData()
        const file = data.get('image')
        const collection = data.get('collection')
        const title = message(data.get('title'),80)
        if (!(file instanceof File) || !(await this.collectionExists(collection)) || !title || data.get('rights') !== 'on') return json({error:'Image, collection and rights declaration are required.'},422)
        if ((await this.storage.list({prefix:'asset:',limit:200})).size >= 200) return json({error:'Workspace is at capacity.'},409)
        const asset = await this.storeAsset(new Uint8Array(await file.arrayBuffer()),{kind:'image',title,collection,provider:'Operator import',rights:'commercial-permitted'})
        await this.storage.put(assetKey(asset.id),asset)
        return json(publicAsset(asset),201)
      }
      if (method !== 'POST') return json({error:'Not found.'},404)
      const input = JSON.parse(new TextDecoder().decode(await readBounded(request.body,16_000)))
      if (route === 'jobs') return await this.enqueue(input)
      if (route === 'collections') return await this.createCollection(input)
      if (route === 'direction') return await this.addDirection(input)
      if (route === 'direction-suggestion') return await this.suggest(input)
      if (route === 'usage-record') return await this.recordUse(input)
      if (route === 'cancel') return await this.cancel(input.id)
      if (route === 'review') return await this.review(input)
      if (route === 'delivery') {
        const asset = await this.storage.get(assetKey(input.id))
        if (!isApproved(asset)) return json({error:'Approval and commercial rights are required.'},409)
        const delivery = await this.sign(asset,'delivery',600)
        await this.storage.put('delivery:' + crypto.randomUUID(),{assetId:asset.id,digest:asset.sha256,at:new Date().toISOString(),ttlSeconds:600})
        return json({url:delivery,ttlSeconds:600})
      }
      return json({error:'Not found.'},404)
    } catch {
      return json({error:'Request could not be completed. Check input limits and workspace configuration.'},422)
    }
  }

  async review(input) {
    if (!idPattern.test(input.id) || !['selected','changes'].includes(input.state)) return json({error:'Invalid review.'},422)
    return this.storage.transaction(async tx => {
      const key = assetKey(input.id)
      const asset = await tx.get(key)
      if (!asset || asset.sha256 !== input.digest || (input.state === 'selected' && asset.rights !== 'commercial-permitted')) return json({error:'Review requires the exact asset and commercial rights.'},409)
      asset.review = {state:input.state,digest:input.digest,note:message(input.note,500),at:new Date().toISOString()}
      await tx.put(key,asset)
      return json(publicAsset(asset))
    })
  }

  async cancel(id) {
    if (!idPattern.test(id)) return json({error:'Invalid batch ID.'},422)
    return this.storage.transaction(async tx => {
      const job = await tx.get(jobKey(id))
      if (!job) return json({error:'Batch not found.'},404)
      if (!job.done) {
        job.cancel = true
        const usage = await tx.get('usage') ?? {...usageDefault}
        for (const slot of job.slots.filter(item => item.state === 'queued')) {
          slot.state = 'canceled'
          usage.reservedMicroUsd -= job.model.maxMicroUsd
        }
        job.done = !job.slots.some(slot => active.has(slot.state))
        await tx.put('usage',usage)
        await tx.put(jobKey(id),job)
        if (!job.done) await tx.setAlarm(Date.now() + alarms.next)
      }
      return json(publicJob(job))
    })
  }

  async claim() {
    return this.storage.transaction(async tx => {
      const jobs = await tx.list({prefix:'job:'})
      const pending = [...jobs.values()].filter(job => !job.done).sort((a,b) => a.createdAt.localeCompare(b.createdAt))
      for (const job of pending) {
        const slot = job.slots.find(item => active.has(item.state))
        if (!slot) continue
        const usage = await tx.get('usage') ?? {...usageDefault}
        if (slot.state === 'queued') {
          const now = Date.now()
          const live = budgetUntil(this.env,now)
          const current = Object.values(profiles(this.env)).find(model => model.model === job.model.model)
          const source = job.referenceId ? await tx.get(assetKey(job.referenceId)) : null
          if (!live || now >= job.deadline || usage.committedMicroUsd + usage.reservedMicroUsd > live.max ||
            current?.maxMicroUsd !== job.model.maxMicroUsd || (job.referenceId && (!isApproved(source) || source.sha256 !== job.referenceDigest))) {
            for (const item of job.slots.filter(item => item.state === 'queued')) {
              item.state = 'failed'; item.error = 'Admission settings or approval changed before submission.'
              usage.reservedMicroUsd -= job.model.maxMicroUsd
            }
            job.done = true
            await tx.put('usage',usage)
            await tx.put(jobKey(job.id),job)
            continue
          }
          slot.state = 'submitting'
          slot.committed = true
          slot.startedAt = now
          usage.reservedMicroUsd -= job.model.maxMicroUsd
          usage.committedMicroUsd += job.model.maxMicroUsd
          await tx.put('usage',usage)
          await tx.put(jobKey(job.id),job)
          await tx.setAlarm(Date.now() + alarms.stale)
          return {job,index:job.slots.indexOf(slot),slot,action:'submit',source}
        }
        if (slot.state === 'submitting') {
          if (Date.now() - slot.startedAt < alarms.stale) {
            await tx.setAlarm(slot.startedAt + alarms.stale)
            return null
          }
          slot.state = job.cancel ? 'canceled' : 'failed'
          slot.error = 'Submission outcome unknown; reserved maximum remains committed.'
          job.done = !job.slots.some(item => active.has(item.state))
          await tx.put(jobKey(job.id),job)
          await tx.setAlarm(Date.now() + alarms.next)
          return null
        }
        if (slot.state === 'processing' || slot.state === 'canceling') {
          await tx.setAlarm(Date.now() + alarms.poll)
          return {job,index:job.slots.indexOf(slot),slot,action:job.cancel ? 'cancel-provider' : 'poll'}
        }
      }
      return null
    })
  }

  async complete(claim, result) {
    await this.storage.transaction(async tx => {
      const latest = await tx.get(jobKey(claim.job.id))
      const slot = latest.slots[claim.index]
      if (slot.state !== claim.slot.state) return
      if (result.asset && !latest.cancel) {
        await tx.put(assetKey(result.asset.id),result.asset)
        slot.assetId = result.asset.id
      }
      const {state,error,providerId,polls} = result
      Object.assign(slot,{state,...(error ? {error} : {}),...(providerId ? {providerId} : {}),...(polls !== undefined ? {polls} : {})})
      if (latest.cancel && state === 'complete') slot.state = 'canceled'
      latest.done = !latest.slots.some(item => active.has(item.state))
      await tx.put(jobKey(latest.id),latest)
      await tx.setAlarm(Date.now() + (slot.state === 'processing' || slot.state === 'canceling' ? alarms.poll : alarms.next))
    })
  }

  async alarm() {
    const claim = await this.claim()
    if (!claim) return
    const {job,slot,source,action} = claim
    const finish = async bytes => ({state:'complete',asset:await this.storeAsset(bytes,{
      jobId:job.id,title:job.title + ' · ' + (claim.index+1),kind:job.model.kind,collection:job.collection,
      provider:job.model.provider,model:job.model.model,providerId:slot.providerId,prompt:job.prompt,revision:job.revision,
      referenceDigest:job.referenceDigest,rights:job.model.kind === 'image' || this.env.MEDIA_HIGGS_COMMERCIAL === 'true' ? 'commercial-permitted' : 'rights-unverified',
    })})
    let result
    try {
      if (action === 'submit' && job.model.kind === 'image') {
        result = await finish(await generateStill(this.env,{model:job.model.model,prompt:job.prompt,seed:slot.seed},source))
      } else if (action === 'submit') {
        const referenceUrl = await this.sign(source,'reference',1800)
        result = {state:'processing',providerId:await submitMotion(this.env,job,referenceUrl),polls:0}
      } else {
        if ((slot.polls ?? 0) >= maxPolls) throw new Error('Provider status timed out.')
        if (action === 'cancel-provider' && slot.state !== 'canceling') {
          try { await cancelMotion(this.env,slot.providerId) } catch { /* Poll to resolve the provider outcome. */ }
          result = {state:'canceling',polls:(slot.polls ?? 0)+1}
        } else {
          const status = await checkMotion(this.env,slot.providerId)
          if (['failed','nsfw','canceled'].includes(status.status)) result = {state:status.status === 'canceled' ? 'canceled' : 'failed',error:'Provider reported ' + status.status + '.'}
          else if (status.status === 'completed') result = job.cancel ? {state:'canceled'} : await finish(await motionBytes(this.env,status.video?.url))
          else result = {state:slot.state,polls:(slot.polls ?? 0)+1}
        }
      }
    } catch (error) {
      if (action === 'poll' && /^Higgsfield HTTP (429|5\d\d)$/.test(error.message) && (slot.polls ?? 0) < maxPolls) {
        result = {state:slot.state,polls:(slot.polls ?? 0)+1}
      } else result = {state:job.cancel ? 'canceled' : 'failed',error:message(error.message,180) || 'Provider failed.'}
    }
    await this.complete(claim,result)
  }
}
