export const movements = ['Locked', 'Dolly in', 'Dolly out', 'Pan left', 'Pan right', 'Tilt up', 'Tilt down', 'Orbit left', 'Orbit right']
export const lenses = [18, 24, 28, 35, 40, 50, 65, 75, 85, 100, 135]
export const ratios = ['2.39:1', '16:9', '3:2', '4:3', '4:5', '9:16', '1:1']
export const durations = Array.from({length:14}, (_, index) => index + 2)
const allowed = { lens:lenses, movement:movements, duration:durations, ratio:ratios }
const secondsByWord = Object.fromEntries('two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen'
  .split(' ').map((word,index) => [word,index + 2]))
export const shotLabels = {lens:'Lens', movement:'Movement', duration:'Duration', ratio:'Aspect'}
export const defaults = Object.freeze({lens:35, movement:'Dolly in', duration:5, ratio:'2.39:1'})

const movementAliases = [
  [/\b(?:push[ -]?in|dolly[ -]?in|track[ -]?in)\b/g, 'Dolly in'],
  [/\b(?:pull[ -]?out|dolly[ -]?out|track[ -]?out|pull[ -]?back)\b/g, 'Dolly out'],
  [/\bpan[ -]?left\b/g, 'Pan left'], [/\bpan[ -]?right\b/g, 'Pan right'],
  [/\btilt[ -]?up\b/g, 'Tilt up'], [/\btilt[ -]?down\b/g, 'Tilt down'],
  [/\borbit[ -]?left\b/g, 'Orbit left'], [/\borbit[ -]?right\b/g, 'Orbit right'],
  [/\b(?:lock(?:ed)?[ -]?off|locked camera|lock the camera|static camera|hold the camera)\b/g, 'Locked'],
]

function lastAllowed(matches, values, parse = value => value) {
  return [...matches].map(match => parse(match[1])).filter(value => values.includes(value)).at(-1)
}

function affirmative(input, matches) {
  return [...matches].filter(match => !/\b(?:no|not|never|avoid|don['’]t)\s+(?:(?:use|a|the|any|shoot|set)\s+){0,4}$/.test(
    input.slice(Math.max(0,match.index - 36),match.index)
  ))
}

// Renderable tool results carry data only. The renderer owns markup and actions.
export function shotIntent(text, context) {
  const input = String(text).slice(0,1800).toLowerCase()
  const lens = lastAllowed(affirmative(input,input.matchAll(/\b(\d{2,3})\s*mm\b/g)),lenses,Number)
  const duration = lastAllowed(affirmative(input,input.matchAll(/\b(\d{1,2}|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen)\s*(?:seconds?|secs?|s)\b/g)),durations,value => secondsByWord[value] ?? Number(value))
  const ratio = lastAllowed(affirmative(input,input.matchAll(/\b(2\.39:1|16:9|3:2|4:3|4:5|9:16|1:1)\b/g)),ratios)
    ?? (affirmative(input,input.matchAll(/\bvertical\b/g)).length ? '9:16' : undefined)
  const movement = movementAliases.flatMap(([pattern, value]) =>
    affirmative(input,input.matchAll(pattern)).map(match => [match.index,value])
  ).sort(([a],[b]) => a-b).at(-1)?.[1]
  const settings = Object.fromEntries(Object.entries({lens,movement,duration,ratio}).filter(([,value]) => value !== undefined))
  const type = Object.keys(settings).length ? 'shot-plan' : 'direction-note'
  return validateCard({type, frameId:context.frameId, settings})
}

export function validateCard(card) {
  if (!card || !['shot-plan','direction-note'].includes(card.type) || typeof card.frameId !== 'string' || card.frameId.length > 100 ||
      !card.settings || typeof card.settings !== 'object' || Array.isArray(card.settings)) return null
  const entries = Object.entries(card.settings)
  if (entries.some(([key,value]) => !Object.hasOwn(allowed,key) || !allowed[key].includes(value))) return null
  if ((card.type === 'shot-plan') !== Boolean(entries.length)) return null
  return {type:card.type,frameId:card.frameId,settings:Object.fromEntries(entries)}
}

export function compareSettings(settings, patch) {
  return Object.keys(patch).every(key => Object.hasOwn(allowed,key) && settings[key] === patch[key])
}

export function settingText(key, value) {
  if (key === 'lens') return value + ' mm'
  if (key === 'duration') return value + ' s'
  return value
}

export function motionFrames(movement) {
  switch (movement) {
    case 'Dolly in': return ['scale(1.02)','scale(1.18)']
    case 'Dolly out': return ['scale(1.18)','scale(1.02)']
    case 'Pan left': return ['scale(1.16) translateX(-4%)','scale(1.16) translateX(4%)']
    case 'Pan right': return ['scale(1.16) translateX(4%)','scale(1.16) translateX(-4%)']
    case 'Tilt up': return ['scale(1.16) translateY(-4%)','scale(1.16) translateY(4%)']
    case 'Tilt down': return ['scale(1.16) translateY(4%)','scale(1.16) translateY(-4%)']
    case 'Orbit left': return ['scale(1.13) translateX(-3%) rotate(.5deg)','scale(1.18) translateX(3%) rotate(-.5deg)']
    case 'Orbit right': return ['scale(1.13) translateX(3%) rotate(-.5deg)','scale(1.18) translateX(-3%) rotate(.5deg)']
    default: return ['scale(1)','scale(1)']
  }
}
