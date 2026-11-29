import { readFile } from 'node:fs/promises'
import { samples } from '../public/media-engine/studio-data.mjs'

const env = process.env
const slug = /^[a-z][a-z0-9-]{1,61}[a-z0-9]$/
const account = env.CLOUDFLARE_ACCOUNT_ID
const bucket = env.MEDIA_R2_BUCKET
const script = env.MEDIA_WORKER_NAME
const token = env.CLOUDFLARE_API_TOKEN
if (!/^[\da-f]{32}$/.test(account ?? '') || !slug.test(bucket ?? '') || !slug.test(script ?? '') || !token) {
  throw new Error('Set CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, MEDIA_R2_BUCKET and MEDIA_WORKER_NAME.')
}

const prefix = 'https://api.cloudflare.com/client/v4/accounts/' + account
const scriptPath = '/workers/scripts/' + script
async function send(path, init = {}, missingOk = false) {
  const headers = new Headers(init.headers)
  headers.set('authorization','Bearer ' + token)
  const response = await fetch(prefix + path,{...init,headers,redirect:'error'})
  if (response.status === 404 && missingOk) return null
  if (!response.ok) throw new Error('Cloudflare ' + response.status + ' for ' + path + ': ' + (await response.text()).slice(0,500))
  return (await response.json()).result
}

const existing = await send(scriptPath + '/settings',{},true)
if (existing && !existing.bindings?.some(binding => binding.name === 'MEDIA_DESK' && binding.class_name === 'MediaDesk')) {
  throw new Error('The selected Worker belongs to another application.')
}
const previewRoot = new URL('../public/media-engine/',import.meta.url)
const serverRoot = new URL('../media-engine/',import.meta.url)
const files = {'index.html':'text/html; charset=utf-8','studio.css':'text/css; charset=utf-8','studio-data.mjs':'text/javascript; charset=utf-8','studio.mjs':'text/javascript; charset=utf-8','director.mjs':'text/javascript; charset=utf-8'}
const staticFiles = Object.fromEntries(await Promise.all(Object.entries(files).map(async ([name,type]) =>
  [name,{type,text:await readFile(new URL(name,previewRoot),'utf8')}]
)))
for (const file of ['return-signal.webp','cartographer.webp','terracotta-mug.webp']) {
  const bytes = await readFile(new URL('art/' + file,previewRoot))
  const key = encodeURIComponent('gencreator-media-engine/preview/art/' + file)
  await send('/r2/buckets/' + bucket + '/objects/' + key,{method:'PUT',headers:{'content-type':'image/webp'},body:bytes})
}
if (env.MEDIA_MIRROR_ARCANEA === 'true') {
  for (const image of samples.find(collection => collection.id === 'mythic').images) {
    const name = 'mythic-' + image.title.toLowerCase() + '.webp'
    const response = await fetch(image.sourceUrl,{redirect:'error',signal:AbortSignal.timeout(15_000)})
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/webp')) throw Error('Published Arcanea derivative is unavailable: ' + image.title)
    const bytes = await response.arrayBuffer()
    if (bytes.byteLength > 1_000_000) throw Error('Arcanea display derivative exceeds 1 MB.')
    const key = encodeURIComponent('gencreator-media-engine/preview/art/' + name)
    await send('/r2/buckets/' + bucket + '/objects/' + key,{method:'PUT',headers:{'content-type':'image/webp'},body:bytes})
    staticFiles['studio-data.mjs'].text = staticFiles['studio-data.mjs'].text.replace('"src": ' + JSON.stringify(image.sourceUrl),'"src": "./art/' + name + '"')
  }
}

const meta = {
  main_module:'entry.mjs',compatibility_date:'2026-11-29',
  bindings:[
    {name:'MEDIA',type:'r2_bucket',bucket_name:bucket},
    {name:'MEDIA_DESK',type:'durable_object_namespace',class_name:'MediaDesk'},
    {name:'AI',type:'ai'},
  ],
  ...(existing ? {keep_bindings:['secret_text']} : {migrations:{new_tag:'media-v1',new_sqlite_classes:['MediaDesk']}}),
}
for (const name of ['MEDIA_WORKSPACE','MEDIA_PUBLIC_ORIGIN','MEDIA_IMAGE_ENABLED','MEDIA_DIRECTION_ENABLED','MEDIA_ENABLE_UNTIL','MEDIA_MAX_MICRO_USD','MEDIA_HIGGS_MAX_MICRO_USD','MEDIA_HIGGS_CDN_HOSTS','MEDIA_HIGGS_COMMERCIAL','MEDIA_CHECKOUT_ENABLED','MEDIA_CHECKOUT_SELF','MEDIA_CHECKOUT_STUDIO','MEDIA_CHECKOUT_HOSTED']) {
  if (env[name]) meta.bindings.push({name,type:'plain_text',text:env[name]})
}
const upload = new FormData()
upload.set('metadata',new Blob([JSON.stringify(meta)],{type:'application/json'}))
const source = {
  'entry.mjs': "import {mediaWorker,MediaDesk} from './worker.mjs'; import assets from './static.mjs'; export {MediaDesk}; export default mediaWorker(assets);",
  'static.mjs':'export default ' + JSON.stringify(staticFiles),
  'worker.mjs':await readFile(new URL('worker.mjs',serverRoot),'utf8'),
  'providers.mjs':await readFile(new URL('providers.mjs',serverRoot),'utf8'),
}
for (const [name,text] of Object.entries(source)) upload.set(name,new Blob([text],{type:'application/javascript+module'}),name)
const deployment = await send(scriptPath,{method:'PUT',body:upload})
if (env.MEDIA_ENABLE_WORKERS_DEV === 'true') {
  await send(scriptPath + '/subdomain',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({enabled:true,previews_enabled:false})})
}
console.log(JSON.stringify({worker:script,deployment:deployment?.deployment_id ?? deployment?.id ?? null}))
