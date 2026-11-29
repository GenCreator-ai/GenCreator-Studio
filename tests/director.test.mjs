import assert from 'node:assert/strict'
import test from 'node:test'
import { compareSettings, defaults, motionFrames, shotIntent, validateCard } from '../public/media-engine/director.mjs'

test('complete camera instructions become a bounded proposal for the active frame', () => {
  assert.deepEqual(shotIntent('Push in at 50mm for six seconds, framed at 9:16.',{frameId:'frame-2'}),{
    type:'shot-plan',frameId:'frame-2',settings:{lens:50,movement:'Dolly in',duration:6,ratio:'9:16'},
  })
})

test('the most recent supported choice takes precedence', () => {
  const {settings} = shotIntent('Pan left on 35 mm, then lock the camera at 65 mm. Vertical, 5s.',{frameId:'frame-1'})
  assert.deepEqual(settings,{lens:65,movement:'Locked',duration:5,ratio:'9:16'})
})

test('a continuity note preserves prose without inventing camera values', () => {
  assert.deepEqual(shotIntent('Lock the silhouette and preserve the colors.',{frameId:'frame-1'}),{
    type:'direction-note',frameId:'frame-1',settings:{},
  })
})

test('negated camera directives stay out of the proposed controls', () => {
  const spec = shotIntent('Avoid pan left, never use 65 mm and no vertical crop. Lock the camera.',{frameId:'frame-1'})
  assert.deepEqual(spec.settings,{movement:'Locked'})
})

test('catalog rejects arbitrary controls and out-of-range props', () => {
  for (const settings of [{duration:75},{action:'render'},{lens:'65'}]) {
    assert.equal(validateCard({type:'shot-plan',frameId:'frame-1',settings}),null)
  }
  assert.equal(validateCard({type:'raw-html',frameId:'frame-1',settings:{}}),null)
})

test('comparison and rehearsal use only their supported settings', () => {
  assert.equal(compareSettings(defaults,{lens:35}),true)
  assert.equal(compareSettings(defaults,{lens:65}),false)
  assert.deepEqual(motionFrames('Locked'),['scale(1)','scale(1)'])
  assert.notEqual(...motionFrames('Dolly in'))
})
