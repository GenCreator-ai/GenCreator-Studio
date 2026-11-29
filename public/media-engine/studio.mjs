import { packs, samples } from './studio-data.mjs'

const $ = id => document.getElementById(id)
const node = (tag, text, className) => {
  const element = document.createElement(tag)
  if (text) element.textContent = text
  if (className) element.className = className
  return element
}
const button = (text, action, className = 'outline') => {
  const element = node('button', text, className)
  element.type = 'button'
  element.addEventListener('click', action)
  return element
}
const fallback = { collection: 'signal', collections:[], packByCollection: {}, frameByCollection: {}, notes: {}, reviews: {}, comparisons: {} }
let state
try { state = { ...fallback, ...JSON.parse(sessionStorage.getItem('gencreator-preview-v1') || '{}') } } catch { state = fallback }
let view = 'gallery'
let token = ''
let runtime = null
let previewUrls = new Map()
let noticeTimeout, refreshTimeout
const apiRoot = '/api/media/'
const allCollections = () => samples.concat(runtime ? runtime.collections ?? [] : state.collections)
const current = () => allCollections().find(item => item.id === state.collection) ?? samples[0]
const pack = () => packs.find(item => item.id === state.packByCollection[current().id]) ?? packs.find(item => item.id === current().pack)
const frames = () => (current().images ?? []).concat((runtime?.assets ?? []).filter(asset => asset.collection === current().id).map(asset => ({
  ...asset, src: previewUrls.get(asset.id), alt: asset.title, caption: asset.kind === 'video' ? 'Generated clip' : 'Studio frame', origin: asset.model || 'Imported master',
})))
const selected = () => frames().find(frame => frame.id === state.frameByCollection[current().id]) ?? frames()[0]
const review = frame => frame.review ?? state.reviews[frame.id] ?? { state: 'pending' }
const money = micros => new Intl.NumberFormat('en-US', { style:'currency', currency:'USD', maximumFractionDigits:6 }).format(micros / 1e6)

function save() {
  try { sessionStorage.setItem('gencreator-preview-v1', JSON.stringify(state)) } catch { /* Private browsing can block storage. */ }
}
function toast(message) {
  clearTimeout(noticeTimeout)
  $('notice').textContent = message
  noticeTimeout = setTimeout(() => { $('notice').textContent = '' }, 3500)
}
function image(frame, decorative = false, priority = false) {
  const media = node('img')
  if (frame.src) media.src = frame.src
  media.addEventListener('error',() => {
    if (frame.sourceUrl && media.src !== frame.sourceUrl) media.src = frame.sourceUrl
    else media.hidden = true
  })
  media.width = frame.width || 1024
  media.height = frame.height || 1024
  media.alt = decorative ? '' : frame.alt
  media.loading = priority ? 'eager' : 'lazy'
  if (priority) media.fetchPriority = 'high'
  return media
}
function choose(id) {
  state.frameByCollection[current().id] = id
  save()
  drawGallery()
  drawReview()
  $('frames').querySelector('[aria-pressed=true]')?.focus()
}
function drawCollections() {
  $('collections').replaceChildren(...allCollections().map(item => {
    const itemButton = button('', () => {
      state.collection = item.id
      save()
      draw()
      $('collections').querySelector('[aria-pressed=true]')?.focus()
    }, 'collection')
    const words = node('div', item.title)
    words.append(node('span', item.subtitle))
    itemButton.setAttribute('aria-pressed', String(item.id === current().id))
    if (item.images?.length) itemButton.append(image(item.images[0], true))
    itemButton.append(words)
    return itemButton
  }))
}
function drawGallery() {
  const collection = current()
  const selectedFrame = selected()
  $('collectionKind').textContent = collection.subtitle
  $('collectionTitle').textContent = collection.title
  $('collectionMeta').textContent = collection.meta
  $('compare').disabled = frames().length < 2
  const compareFrame = selectedFrame && state.comparisons[collection.id] && frames().find(frame => frame.id !== selectedFrame.id)
  $('compare').setAttribute('aria-pressed', String(Boolean(compareFrame)))
  $('compare').textContent = compareFrame ? 'Close comparison' : 'Compare frames'
  const panes = [selectedFrame, compareFrame].filter(Boolean).map((frame, index) => {
    const holder = node('figure', '', 'stage-pane')
    const caption = node('figcaption')
    const captionCopy = node('div')
    captionCopy.append(node('strong', frame.title), node('small', frame.caption))
    caption.append(captionCopy, node('span', index ? 'Reference' : frame.origin, 'chip'))
    if (frame.kind === 'video') {
      const player = node('video')
      player.controls = true
      player.playsInline = true
      player.preload = 'metadata'
      player.src = frame.src
      player.setAttribute('aria-label', frame.title + ' silent motion study')
      holder.append(player)
    } else {
      holder.append(image(frame, false, index === 0))
    }
    holder.append(caption)
    return holder
  })
  $('stage').replaceChildren(...panes)
  if (!selectedFrame) {
    const empty = node('div','','empty-stage')
    empty.append(node('h2','Start with a frame'),node('p',runtime ? 'Import a reference or queue the first shot.' : 'Use the storyboard to define shots and export your direction.'))
    empty.append(button(runtime ? 'Import reference' : 'Open storyboard', runtime ? uploadReference : () => setView('board')))
    $('stage').append(empty)
  }
  $('frameCount').textContent = frames().length + ' frames'
  $('frames').replaceChildren(...frames().map(frame => {
    const tile = button('', () => choose(frame.id), 'frame')
    tile.setAttribute('aria-pressed', String(frame.id === selectedFrame.id))
    tile.append(frame.kind === 'video' ? node('span', '▶', 'video-thumb') : image(frame, true), node('span', frame.title))
    return tile
  }))
}
function notes() { return (runtime ? runtime.directions?.[current().id] : state.notes[current().id]) ?? [] }
function constraints() { return [...pack().constraints,...(current().constraints ? [current().constraints] : [])] }
function drawDirection() {
  const opening = node('div', '', 'message')
  opening.append(node('strong', pack().name), node('p', pack().brief))
  const checks = node('ul', '', 'constraints')
  for (const constraint of constraints()) checks.append(node('li', constraint))
  opening.append(checks)
  const messages = notes().flatMap((entry, index) => {
    const user = node('div', '', 'message')
    user.dataset.author = 'You'
    user.append(node('strong', 'You'), node('p', entry.text))
    const response = node('div', '', 'message')
    response.append(node('strong', 'Direction ' + String(index + 2).padStart(2, '0')), node('p', 'Saved for ' + entry.frame + '. Carry forward: ' + entry.constraints.join(' · ') + '.'))
    const suggestion = entry.suggestion
    if (!suggestion) return [user,response]
    const model = node('div','','message')
    const status = suggestion.state === 'requested' ? 'Suggestion requested' : 'Suggestion unavailable'
    model.append(node('strong','Director suggestion'),node('p',suggestion.text ?? status))
    return [user,response,model]
  })
  $('conversation').replaceChildren(opening, ...messages)
  $('conversation').scrollTop = $('conversation').scrollHeight
  $('version').textContent = 'v' + String(notes().length + 1).padStart(2, '0')
  $('suggestDirection').hidden = !runtime?.directionAssistant || !notes().length || Boolean(notes().at(-1)?.suggestion)
}
function drawReview() {
  const frame = selected()
  $('reviewStatus').closest('.review').hidden = !frame
  if (!frame) return
  const result = review(frame)
  $('reviewStatus').textContent = { pending:'In review', selected:'Selected', changes:'Changes requested' }[result.state]
  $('reviewNote').value = result.note ?? ''
  $('approve').textContent = frame.sha256 ? 'Approve for use' : 'Select frame'
}
function drawBoard() {
  $('boardPack').textContent = current().title + ' · ' + pack().name
  $('shots').replaceChildren(...pack().shots.map((shot, index) => {
    const row = node('article', '', 'shot')
    const copy = node('div')
    const frame = frames()[index]
    copy.append(node('h2', shot), node('p', frame ? frame.title + ' · ' + (review(frame).state === 'selected' ? 'selected' : 'ready for review') : 'Open shot'))
    row.append(node('span', String(index + 1).padStart(2, '0'), 'chip'), copy)
    if (frame) row.append(button('Open frame', () => { setView('gallery'); choose(frame.id) }))
    return row
  }))
}
function drawPacks() {
  $('packList').replaceChildren(...packs.map(item => {
    const article = node('article', '', 'pack')
    article.append(node('span', item.ratio, 'eyebrow'), node('h2', item.name), node('p', item.brief),
      button('View production brief', () => dialog(item.name, stack => {
        stack.append(node('p', item.prompt))
        for (const [heading, list] of [['Deliverables',item.outputs],['Review gates',item.review]]) {
          const content = node('ul')
          for (const line of list) content.append(node('li',line))
          stack.append(node('h3',heading),content)
        }
      }), 'text-button'),
      button(item.id === pack().id ? 'Active pack' : 'Use pack', () => {
        const activeButton = document.activeElement
        state.packByCollection[current().id] = item.id
        save()
        drawDirection()
        drawPacks()
        toast(item.name + ' applied')
        if (activeButton?.closest('#packList')) {
          const activeCard = [...$('packList').children].find(card => card.querySelector('h2').textContent === item.name)
          activeCard?.querySelector('button')?.focus()
        }
      }))
    if (item.id === pack().id) article.lastElementChild.disabled = true
    return article
  }))
}
function setView(next) {
  view = next
  for (const tab of document.querySelectorAll('[data-view]')) {
    if (tab.dataset.view === view) tab.setAttribute('aria-current', 'page')
    else tab.removeAttribute('aria-current')
  }
  for (const section of ['gallery','board','packs']) $(section).hidden = section !== view
  if (view === 'board') drawBoard()
  if (view === 'packs') drawPacks()
}
function draw() {
  drawCollections()
  drawGallery()
  drawDirection()
  drawReview()
  setView(view)
  if (runtime) {
    $('environment').lastChild.textContent = ' Operator'
    $('usage').textContent = money(runtime.usage?.committedMicroUsd ?? 0)
  }
}
function dialog(title, fill) {
  $('modalTitle').textContent = title
  $('modalContent').replaceChildren()
  const stack = node('div', '', 'modal-stack')
  fill(stack)
  $('modalContent').append(stack)
  if (!$('modal').open) $('modal').showModal()
}
function exportJson() {
  const collection = current()
  const packConfig = pack()
  const manifest = {
    schema: 'gencreator.media-export.v1', createdAt: new Date().toISOString(),
    collection: { id:collection.id, title:collection.title }, workflow:packConfig,
    revisions: notes(), storyboard: packConfig.shots.map((shot, index) => ({ shot, frameId: frames()[index]?.id ?? null })),
    selected: frames().filter(frame => review(frame).state === 'selected').map(({id,title,rights,origin,sha256}) => ({id,title,rights,origin,sha256,review:review({id,review:frames().find(x=>x.id===id).review})})),
    usage: runtime?.usage ?? { committedMicroUsd:0, currency:'USD', basis:'preview' },
    deliveryRecords: (runtime?.usageRecords ?? []).filter(record => record.collection === collection.id),
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(manifest, null, 2)], {type:'application/json'}))
  const link = node('a')
  link.href = url
  link.download = collection.id + '-production-manifest.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  toast('Production manifest downloaded')
}
async function api(path, { method = 'GET', body, raw } = {}) {
  const headers = token ? {authorization:'Bearer ' + token} : {}
  if (body !== undefined) headers['content-type'] = 'application/json'
  const response = await fetch(apiRoot + path, { method, headers, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)) })
  if (response.ok && raw === undefined && path.startsWith('asset/')) return response.blob()
  const payload = await response.json()
  if (!response.ok) throw new Error(payload.error || 'Request failed')
  return payload
}
async function refresh(quiet = false) {
  const next = await api('state')
  await Promise.all(next.assets.map(async asset => {
    if (!previewUrls.has(asset.id)) previewUrls.set(asset.id, URL.createObjectURL(await api('asset/' + asset.id)))
  }))
  const previousAssets = runtime?.assets.length
  runtime = next
  if (quiet) {
    $('usage').textContent = money(runtime.usage.committedMicroUsd)
    if (previousAssets !== runtime.assets.length) { drawGallery(); if (view === 'board') drawBoard() }
    if ($('generationLog')) drawQueue($('generationLog'))
  } else { draw() }
  clearTimeout(refreshTimeout)
  if (runtime.jobs.some(job => !job.done)) refreshTimeout = setTimeout(() => refresh(true).catch(error => toast(error.message)), 3500)
}
async function reviewFrame(status) {
  const frame = selected()
  const note = $('reviewNote').value.trim()
  try {
    if (frame.sha256) {
      await api('review', { method:'POST', body:{ id:frame.id, digest:frame.sha256, state:status, note } })
      await refresh()
    } else {
      state.reviews[frame.id] = { state:status, note }
      save()
      drawReview()
      if (view === 'board') drawBoard()
    }
    toast(status === 'selected' ? 'Frame selected' : 'Changes requested')
  } catch (error) { toast(error.message) }
}
function field(label, input) {
  const container = node('label', label)
  container.append(input)
  return container
}
function connect() {
  dialog('Operator access', stack => {
    const form = node('form', '', 'modal-stack')
    const key = node('input')
    key.type = 'password'
    key.name = 'operator_token'
    key.autocomplete = 'off'
    key.required = true
    const submit = node('button', 'Connect', 'accent')
    submit.type = 'submit'
    form.append(field('Workspace token', key), submit)
    form.addEventListener('submit', async event => {
      event.preventDefault()
      submit.disabled = true
      token = key.value.trim()
      try { await refresh(); $('modal').close(); toast('Workspace connected') }
      catch (error) { token = ''; toast(error.message) }
      finally { submit.disabled = false }
    })
    stack.append(form)
  })
}
function drawQueue(target) {
  target.replaceChildren()
  for (const job of runtime.jobs.slice(-6).reverse()) {
    const row = node('div', '', 'pack')
    row.append(node('strong', job.title), node('small', job.state + ' · ' + money(job.committedMicroUsd) + ' committed / ' + money(job.reservedMicroUsd) + ' reserved'))
    if (!job.done) row.append(button('Cancel batch', async () => {
      try { await api('cancel', { method:'POST', body:{ id:job.id } }); await refresh(true); toast('Cancellation requested') } catch (error) { toast(error.message) }
    }))
    target.append(row)
  }
}
const derivatives = {
  'webp-square': ['1:1 square WebP',1080,1080],
  'webp-portrait': ['4:5 portrait WebP',1080,1350],
  'webp-story': ['9:16 story WebP',1080,1920],
  'webp-wide': ['16:9 wide WebP',1600,900],
}
async function cropFrame(frame, format) {
  const [,width,height] = derivatives[format]
  const bitmap = await createImageBitmap(await api('asset/' + frame.id))
  const canvas = node('canvas'); canvas.width = width; canvas.height = height
  const context = canvas.getContext('2d')
  const scale = Math.max(width / bitmap.width, height / bitmap.height)
  const destWidth = bitmap.width * scale, destHeight = bitmap.height * scale
  context.drawImage(bitmap,(width-destWidth)/2,(height-destHeight)/2,destWidth,destHeight)
  bitmap.close()
  return new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Image encoding failed.')),'image/webp',.9))
}
function deliveryFor(frame) {
  dialog('Deliver approved frame', stack => {
    const form = node('form','','modal-stack')
    const target = node('input'); target.name = 'target'; target.required = true; target.maxLength = 160; target.placeholder = 'Campaign or destination…'
    const format = node('select'); format.name = 'format'
    const options = [['original','Original · 10-minute link'],...(frame.kind === 'image' ? Object.entries(derivatives).map(([value,[label]]) => [value,label]) : [])]
    for (const [value,label] of options) { const option = node('option',label); option.value = value; format.append(option) }
    const submit = node('button','Prepare delivery','accent');submit.type = 'submit'
    form.append(field('Commercial use',target),field('Export format',format),submit)
    form.addEventListener('submit',async event => {
      event.preventDefault(); submit.disabled = true
      const selectedFormat = format.value
      try {
        const blob = selectedFormat === 'original' ? null : await cropFrame(frame,selectedFormat)
        await api('usage-record',{method:'POST',body:{id:frame.id,digest:frame.sha256,target:target.value,format:selectedFormat}})
        const resolved = blob ? URL.createObjectURL(blob) : (await api('delivery',{method:'POST',body:{id:frame.id}})).url
        const link = node('a','Download asset','outline')
        link.href = resolved
        if (blob) {
          link.download = frame.sha256.slice(0,16) + '-' + selectedFormat.slice(5) + '.webp'
          $('modal').addEventListener('close',() => URL.revokeObjectURL(resolved),{once:true})
        }
        stack.querySelector('a')?.remove()
        stack.append(link);link.focus();await refresh(true)
      } catch(error) { toast(error.message) }
      finally { submit.disabled = false }
    })
    stack.append(form,node('small','WebP derivatives use a centered crop. The master and approval record remain available.'))
  })
}
function generation() {
  dialog('Generation & queue', stack => {
    if (!runtime) {
      stack.append(node('p', 'Preview has no provider access. Open a workflow pack to prepare a production prompt.'))
      const download = button('Download prompt', () => {
        const url = URL.createObjectURL(new Blob([pack().prompt, '\n\n', ...notes().map(note => note.text + '\n')], {type:'text/plain'}))
        const link = node('a'); link.href = url; link.download = pack().id + '-prompt.txt'; link.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      })
      stack.append(download)
      return
    }
    const queue = node('div', '', 'modal-stack'); queue.id = 'generationLog'
    const profile = node('select'); profile.name = 'model'
    Object.entries(runtime.models).forEach(([id, model]) => {
      const option = node('option', model.label + ' · ' + money(model.maxMicroUsd)); option.value = id; profile.append(option)
    })
    const count = node('input'); count.type = 'number'; count.name = 'count'; count.min = '1'; count.max = '3'; count.value = '1'
    const form = node('form', '', 'modal-stack')
    const chooseModel = node('div', '', 'inline-form')
    chooseModel.append(field('Model', profile), field('Frames', count))
    const submit = node('button', 'Queue batch', 'accent')
    submit.disabled = !profile.options.length
    form.append(chooseModel, submit)
    const upload = button('Import reference', () => uploadReference())
    const frame = selected()
    if (frame?.sha256 && review(frame).state === 'selected') {
      stack.append(button('Deliver approved frame', () => deliveryFor(frame)))
    }
    form.addEventListener('submit', async event => {
      event.preventDefault(); submit.disabled = true
      try {
        await api('jobs', { method:'POST', body:{
          id:crypto.randomUUID(), collection:current().id, title:pack().name, model:profile.value,
          count:Number(count.value), reference:frame?.sha256 && review(frame).state === 'selected' ? frame.id : null,
          packId:pack().id,
          revision:notes().length + 1, prompt:[pack().prompt,current().constraints,...notes().map(note => note.text)].filter(Boolean).join('\n').slice(0,4000),
        } })
        await refresh(); drawQueue(queue); toast('Batch queued')
      } catch(error) { toast(error.message) }
      finally { submit.disabled = !profile.options.length }
    })
    stack.append(form, upload, queue)
    drawQueue(queue)
  })
}
function uploadReference() {
  dialog('Import reference', stack => {
    const form = node('form', '', 'modal-stack')
    const title = node('input'); title.name = 'title'; title.required = true; title.maxLength = 80
    const image = node('input'); image.name = 'image'; image.type = 'file'; image.accept = 'image/jpeg,image/png,image/webp'; image.required = true
    const rights = node('input'); rights.name = 'rights'; rights.type = 'checkbox'; rights.required = true
    const submit = node('button', 'Save to review', 'accent')
    form.append(field('Reference title', title), field('Image (up to 4 MB)', image), field('I have rights to use this reference in commercial production', rights), submit)
    form.addEventListener('submit', async event => {
      event.preventDefault(); submit.disabled = true
      try {
        const data = new FormData(form); data.set('collection', current().id)
        const result = await api('import', { method:'POST', raw:data })
        await refresh(); $('modal').close(); choose(result.id); toast('Reference imported')
      } catch (error) { toast(error.message) }
      finally { submit.disabled = false }
    })
    stack.append(form)
  })
}
function createCollection() {
  dialog('New collection', stack => {
    const form = node('form','','modal-stack')
    const title = node('input'); title.name = 'title'; title.required = true; title.maxLength = 70
    const goal = node('textarea'); goal.name = 'goal'; goal.required = true; goal.rows = 2; goal.maxLength = 180
    const brand = node('textarea'); brand.name = 'constraints'; brand.rows = 2; brand.maxLength = 500
    const profile = node('select'); profile.name = 'pack'
    for (const item of packs) {
      const option = node('option',item.name); option.value = item.id; profile.append(option)
    }
    const submit = node('button','Create collection','accent'); submit.type = 'submit'
    form.append(field('Name',title),field('Creative brief',goal),field('Brand constraints',brand),field('Workflow',profile),submit)
    form.addEventListener('submit',async event => {
      event.preventDefault(); submit.disabled = true
      const entry = {id:crypto.randomUUID(),title:title.value.trim(),meta:goal.value.trim(),constraints:brand.value.trim(),pack:profile.value,subtitle:'Production collection'}
      if (!entry.title || !entry.meta) { submit.disabled = false; return }
      try {
        if (runtime) {
          await api('collections',{method:'POST',body:entry}); await refresh()
        } else {
          if (state.collections.length >= 20) throw Error('Preview collection limit reached.')
          state.collections.push(entry)
        }
        state.collection = entry.id; save(); setView('gallery'); draw(); $('modal').close()
        $('collections').querySelector('[aria-pressed=true]')?.focus()
      } catch(error) { toast(error.message) }
      finally { submit.disabled = false }
    })
    stack.append(form)
  })
}
async function pricing() {
  let offers = []
  try { offers = (await api('config')).checkout ?? [] } catch { /* Default preview has no checkout. */ }
  dialog('Media Engine plans', stack => {
    const options = [['self','Self-hosted','€149 one-time'],['studio','Studio','€399 one-time'],['hosted','Hosted','€29–149 / month']]
    for (const [id,name,value] of options) {
      const row = node('article', '', 'pack')
      row.append(node('h3', name), node('p', value))
      const offer = offers.find(item => item.id === id)
      if (offer) {
        const link = node('a', 'Open checkout', 'outline')
        link.href = offer.url; link.rel = 'noopener noreferrer'; row.append(link)
      }
      stack.append(row)
    }
    stack.append(node('small', offers.length ? 'Expensive generation is separately metered.' : 'Proposed pricing · checkout is currently unavailable.'))
  })
}
for (const tab of document.querySelectorAll('[data-view]')) tab.addEventListener('click', () => setView(tab.dataset.view))
$('compare').addEventListener('click', () => {
  state.comparisons[current().id] = !state.comparisons[current().id]; save(); drawGallery()
})
$('direction').addEventListener('submit', async event => {
  event.preventDefault()
  const text = $('note').value.trim()
  if (!text) return
  const button = event.currentTarget.querySelector('button')
  button.disabled = true
  const note = {text,frame:selected()?.title ?? 'Open shot',pack:pack().id,constraints:constraints(),createdAt:new Date().toISOString()}
  try {
    if (notes().length >= 30) throw Error('This collection has reached its direction revision limit.')
    if (runtime) {
      await api('direction',{method:'POST',body:{collection:current().id,expected:notes().length,...note}})
      await refresh()
    } else {
      state.notes[current().id] = [...notes(),note]
      drawDirection()
    }
    $('note').value = ''; save(); toast('Direction saved')
  } catch(error) { toast(error.message) }
  finally { button.disabled = false }
})
$('approve').addEventListener('click', () => reviewFrame('selected'))
$('reject').addEventListener('click', () => reviewFrame('changes'))
$('export').addEventListener('click', exportJson)
$('close').addEventListener('click', () => $('modal').close())
$('connect').addEventListener('click', connect)
$('suggestDirection').addEventListener('click',async event => {
  const action = event.currentTarget
  action.disabled = true
  try {
    const output = await api('direction-suggestion',{method:'POST',body:{collection:current().id,version:notes().at(-1).version}})
    await refresh(); if (output.state === 'failed') toast('Direction model did not return a suggestion')
  } catch (error) { toast(error.message) }
  finally { action.disabled = false }
})
$('newCollection').addEventListener('click',createCollection)
$('generation').addEventListener('click', generation)
$('pricing').addEventListener('click', pricing)
draw()
api('config').then(config => { $('connect').hidden = !config.operator }).catch(() => {})
