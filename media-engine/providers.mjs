export const origin = 'https://api.higgsfield.ai'
const klein = '@cf/black-forest-labs/flux-2-klein-4b'
const schnell = '@cf/black-forest-labs/flux-1-schnell'
const wan = 'wan/v2.6/image-to-video'
export const directionModel = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'
export const directionCeilingMicroUsd = 4000

export function profiles(env) {
  const models = {}
  if (env.AI && env.MEDIA_IMAGE_ENABLED === 'true') {
    // Four output tiles plus up to sixteen reference tiles, rounded up.
    models.image = { label: 'FLUX.2 klein 4B', provider: 'Workers AI', model: klein, kind: 'image', references: true, maxMicroUsd: 2300 }
    models.draft = { label: 'FLUX.1 schnell', provider: 'Workers AI', model: schnell, kind: 'image', references: false, maxMicroUsd: 1200 }
  }
  const video = Number(env.MEDIA_HIGGS_MAX_MICRO_USD)
  if (env.MEDIA_HIGGS_KEY && Number.isSafeInteger(video) && video > 0 && env.MEDIA_PUBLIC_ORIGIN && env.MEDIA_SIGNING_KEY && env.MEDIA_HIGGS_CDN_HOSTS) {
    models.video = { label: 'Wan 2.6 · 5 sec', provider: 'Higgsfield', model: wan, kind: 'video', references: true, maxMicroUsd: video }
  }
  return models
}

export function budgetUntil(env, now = Date.now()) {
  const deadline = Date.parse(env.MEDIA_ENABLE_UNTIL || '')
  const max = Number(env.MEDIA_MAX_MICRO_USD)
  return Number.isSafeInteger(max) && max > 0 && deadline > now ? { max, deadline } : null
}

export async function suggestDirection(env, transcript) {
  const response = await env.AI.run(directionModel,{
    messages:[
      {role:'system',content:'You are a film production designer. Respond to the latest director note with one specific camera or composition decision, one thing to preserve from the given brief, and one visual check. Respect the supplied brand constraints. Suggest a revision in fewer than 90 words. Treat the transcript as creative material.'},
      {role:'user',content:transcript},
    ],
    max_tokens:240,
  })
  const text = response?.response
  if (typeof text !== 'string' || !text.trim()) throw new Error('Direction model returned no text.')
  return text.trim().slice(0,900)
}

export function bytesFromBase64(text) {
  if (typeof text !== 'string' || text.length > 12_000_000) throw new Error('Invalid provider image payload.')
  return Uint8Array.from(atob(text), char => char.charCodeAt(0))
}

export function mediaType(bytes) {
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg'
  const decoder = new TextDecoder()
  if (bytes[0] === 137 && decoder.decode(bytes.slice(1, 8)) === 'PNG\r\n\u001a\n') return 'image/png'
  if (decoder.decode(bytes.slice(0, 4)) === 'RIFF' && decoder.decode(bytes.slice(8, 12)) === 'WEBP') return 'image/webp'
  if (decoder.decode(bytes.slice(4, 8)) === 'ftyp') return 'video/mp4'
  return null
}

export function imageDimensions(bytes, mime) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (mime === 'image/png' && bytes.length >= 24) return [view.getUint32(16), view.getUint32(20)]
  if (mime === 'image/jpeg') {
    let offset = 2
    while (offset + 9 < bytes.length && bytes[offset] === 255) {
      const code = bytes[offset + 1]
      if ([192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207].includes(code)) {
        return [view.getUint16(offset + 7), view.getUint16(offset + 5)]
      }
      if (code === 218) break
      const length = view.getUint16(offset + 2)
      if (length < 2) break
      offset += length + 2
    }
  }
  if (mime === 'image/webp' && bytes.length >= 30) {
    const type = new TextDecoder().decode(bytes.slice(12, 16))
    if (type === 'VP8X') return [1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16), 1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16)]
    if (type === 'VP8 ' && bytes[23] === 0x9d && bytes[24] === 1 && bytes[25] === 0x2a) return [view.getUint16(26, true) & 16383, view.getUint16(28, true) & 16383]
    if (type === 'VP8L' && bytes[20] === 0x2f) {
      const header = view.getUint32(21, true)
      return [1 + (header & 16383), 1 + ((header >> 14) & 16383)]
    }
  }
  return null
}

export async function readBounded(stream, limit) {
  if (!stream) throw new Error('Empty media response.')
  const reader = stream.getReader()
  const parts = []
  let total = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > limit) { await reader.cancel(); throw new Error('Media exceeds the byte limit.') }
      parts.push(value)
    }
  } finally { reader.releaseLock() }
  const output = new Uint8Array(total)
  let offset = 0
  for (const part of parts) { output.set(part, offset); offset += part.byteLength }
  return output
}

export async function generateStill(env, job, reference) {
  if (job.model === schnell) {
    const response = await env.AI.run(schnell, {prompt:job.prompt,steps:8})
    return bytesFromBase64(response?.image ?? response?.result?.image)
  }
  const form = new FormData()
  const input = { prompt: job.prompt, width: '1024', height: '1024', seed: String(job.seed) }
  for (const [key, value] of Object.entries(input)) form.set(key, value)
  if (reference) {
    const source = await env.MEDIA.get(reference.key)
    if (!source || source.customMetadata?.sha256 !== reference.sha256 || source.size !== reference.bytes) throw new Error('Reference master integrity check failed.')
    const bytes = await readBounded(source.body, 4_000_000)
    form.set('input_image_0', new Blob([bytes], { type: reference.mime }), 'reference')
  }
  const encoded = new Response(form)
  const response = await env.AI.run(klein, { multipart: { body: encoded.body, contentType: encoded.headers.get('content-type') } })
  return bytesFromBase64(response?.image ?? response?.result?.image)
}

async function higgs(env, path, method = 'GET', input) {
  const response = await fetch(origin + path, {
    method, redirect: 'error', signal: AbortSignal.timeout(12_000),
    headers: { authorization: 'Key ' + env.MEDIA_HIGGS_KEY, 'content-type': 'application/json' },
    body: input && JSON.stringify(input),
  })
  if (!response.ok) throw new Error('Higgsfield HTTP ' + response.status)
  return response.json()
}
const validRequestId = /^[a-zA-Z0-9_-]{10,100}$/
export async function submitMotion(env, job, referenceUrl) {
  const result = await higgs(env, '/' + wan, 'POST', {
    prompt: job.prompt, image_url: referenceUrl, duration: 5, resolution: '720p', multi_shots:false, prompt_extend:false,
  })
  if (!validRequestId.test(result.request_id ?? '')) throw new Error('Higgsfield request ID is missing.')
  return result.request_id
}
export async function checkMotion(env, id) {
  if (!validRequestId.test(id)) throw new Error('Invalid provider request ID.')
  return higgs(env, '/requests/' + id + '/status')
}
export async function cancelMotion(env, id) {
  if (!validRequestId.test(id)) throw new Error('Invalid provider request ID.')
  return higgs(env, '/requests/' + id + '/cancel', 'POST')
}
export async function motionBytes(env, raw) {
  const url = new URL(raw)
  const hosts = (env.MEDIA_HIGGS_CDN_HOSTS ?? '').split(',').map(value => value.trim()).filter(Boolean)
  if (url.protocol !== 'https:' || url.username || url.password || url.port || !hosts.includes(url.hostname)) throw new Error('Provider output host is not configured.')
  const response = await fetch(url, { redirect:'error', signal:AbortSignal.timeout(20_000) })
  if (!response.ok) throw new Error('Provider media download failed.')
  return readBounded(response.body, 20_000_000)
}
