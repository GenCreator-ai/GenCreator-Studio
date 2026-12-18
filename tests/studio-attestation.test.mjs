import assert from 'node:assert/strict'
import test from 'node:test'
import {
  BANNED_SLOP_PHRASES,
  SAMPLE_BRIEFS,
  auditBrandVoice,
  buildAttestationPreview,
} from '../lib/studio-attestation.ts'

test('auditBrandVoice flags banned slop phrases and passes clean grounded briefs', () => {
  assert.ok(BANNED_SLOP_PHRASES.includes('seamless'))
  assert.ok(BANNED_SLOP_PHRASES.includes('revolutionary'))

  const blocked = auditBrandVoice(
    'Unleash a seamless, revolutionary creator experience that will unlock growth.'
  )
  assert.equal(blocked.passed, false)
  assert.ok(blocked.matchedPhrases.includes('unleash'))
  assert.ok(blocked.matchedPhrases.includes('seamless'))
  assert.ok(blocked.matchedPhrases.includes('revolutionary'))
  assert.ok(blocked.matchedPhrases.includes('unlock'))

  const shortBrief = auditBrandVoice('Too short')
  assert.equal(shortBrief.passed, false)
  assert.match(shortBrief.statusLabel, /Needs brief/)

  const clean = auditBrandVoice(SAMPLE_BRIEFS[0].brief)
  assert.equal(clean.passed, true)
  assert.deepEqual(clean.matchedPhrases, [])
  assert.ok(clean.wordCount >= 12)
})

test('buildAttestationPreview emits cis.attestation.v1 preview payload without claiming @cis/verify is live', () => {
  const sample = SAMPLE_BRIEFS[0]
  const digest = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  const receipt = buildAttestationPreview({
    captureMode: sample.captureMode,
    humanAuthorRole: sample.humanAuthorRole,
    models: sample.models,
    brief: sample.brief,
    sha256Digest: digest,
  })

  assert.equal(receipt.schema, 'cis.attestation.v1')
  assert.equal(receipt.mode, 'local-browser-preview')
  assert.equal(receipt.voiceGate.passed, true)
  assert.equal(receipt.sha256Digest, digest)
  assert.match(receipt.note, /roadmap/i)
  assert.equal(receipt.channelsPrepared.length, 4)
})
