/**
 * Pure CIS pipeline & brand-voice preview utilities for the homepage workbench.
 * Browser-safe and dependency-free so node:test exercises it directly without Next/DOM.
 */

export const BANNED_SLOP_PHRASES = [
  'seamless',
  'seamlessly',
  'unleash',
  'next-gen',
  'next generation',
  'revolutionary',
  'supercharge',
  'empower',
  'game-changer',
  'cutting-edge',
  'state-of-the-art',
  'best-in-class',
  'unlock',
  "in today's fast-paced world",
] as const

export type ChannelId = 'article' | 'linkedin' | 'bluesky' | 'newsletter'

export interface SampleBrief {
  id: string
  label: string
  captureMode: 'Voice memo' | 'Research notes' | 'Release diff' | 'Studio clip'
  title: string
  brief: string
  humanAuthorRole: string
  models: readonly string[]
  outputs: Record<ChannelId, string>
}

export const SAMPLE_BRIEFS: readonly SampleBrief[] = [
  {
    id: 'edge-architecture',
    label: 'Research notes → Architecture brief',
    captureMode: 'Research notes',
    title: 'Split durable state from stateless Workers routing',
    brief:
      'Keep interactive API routing stateless at the edge, and isolate stateful job ledgers inside single-writer Durable Objects with explicit budget caps and rollback receipts.',
    humanAuthorRole: 'Operator · Systems Architecture',
    models: ['Claude Code (draft)', 'Codex (independent review)'],
    outputs: {
      article:
        '# Single-writer state for edge agents\n\nSeparate stateless request admission from durable SQLite execution inside one Durable Object per job. Every mutation writes an append-only event cursor so disconnects replay cleanly.',
      linkedin:
        'Stateless edge workers should admit work, not hold mutable workflow state.\n\nMoving job leases and cursors into a single-writer Durable Object eliminates race conditions and preserves clean replay after reconnects.',
      bluesky:
        'Pattern: keep HTTP routing stateless and put job leases + replay cursors inside a single-writer Durable Object. Reconnects replay without duplicating paid tool calls.',
      newsletter:
        'This week we moved agent job cursors out of ad-hoc memory into single-writer SQLite storage inside Durable Objects — zero duplicate retries on reconnect.',
    },
  },
  {
    id: 'release-diff',
    label: 'Release diff → Changelog + social pack',
    captureMode: 'Release diff',
    title: 'Fail-closed rate pacer for open-weight gateways',
    brief:
      'Strip hop-by-hop headers before proxying upstream, bound retries on HTTP 429/3021, and fall forward to compatible models without silent schema coercion.',
    humanAuthorRole: 'Operator · Release Maintainer',
    models: ['Local CLI workspace', 'Cross-provider checker'],
    outputs: {
      article:
        '# Hardening local model proxies against header and schema drift\n\nForwarding `Expect: 100-continue` or gzip headers breaks fetch runtimes. Strip hop-by-hop headers before dispatch and validate array-content compatibility per model.',
      linkedin:
        'A small proxy fix prevented subtle 502s across our local dev fleet: strip hop-by-hop headers (especially `expect` and `content-encoding`) and recover gracefully when fallback models reject multi-part message arrays.',
      bluesky:
        'Proxy tip: strip hop-by-hop headers (`expect`, `content-encoding`, `transfer-encoding`) before proxying OpenAI-compatible payloads through Node fetch.',
      newsletter:
        'Two small proxy boundaries caught most upstream 400/502 failures in testing: hop-by-hop header stripping and per-model message schema checks.',
    },
  },
  {
    id: 'voice-memo',
    label: 'Voice memo → Verified tutorial',
    captureMode: 'Voice memo',
    title: 'Keyboard navigation without animation drag',
    brief:
      'Skip open/close animations on high-frequency command and tab switches, reserve custom ease-out curves for state changes under 250ms, and honor reduced motion.',
    humanAuthorRole: 'Operator · Design Engineering',
    models: ['Editor draft', 'Accessibility checklist'],
    outputs: {
      article:
        '# Why high-frequency UI switches should feel instant\n\nControls triggered dozens of times a session feel sluggish when wrapped in 300ms transitions. Reserve ease-out motion for discrete state entrances and keep keyboard tab selection immediate.',
      linkedin:
        'Interface detail worth checking: never animate rapid keyboard tab or command switches. Instant response respects muscle memory, while tactile `:active` scale feedback belongs on explicit button presses.',
      bluesky:
        'UI rule: keep keyboard tab switching instant (0ms) and reserve cubic-bezier ease-out (<250ms) for state reveals.',
      newsletter:
        'Removing transition lag from keyboard-driven tablists and adding explicit `:focus-visible` rings made every interactive surface respond on the first frame.',
    },
  },
] as const

export interface VoiceAuditResult {
  passed: boolean
  matchedPhrases: string[]
  wordCount: number
  charCount: number
  statusLabel: string
}

/**
 * Deterministic @cis/voice preview gate checking anti-slop vocabulary and brief substance.
 */
export function auditBrandVoice(text: string): VoiceAuditResult {
  const normalized = text.trim()
  const lower = normalized.toLowerCase()
  const matchedPhrases = BANNED_SLOP_PHRASES.filter((phrase) => lower.includes(phrase))
  const words = normalized ? normalized.split(/\s+/).filter(Boolean) : []
  const passed = normalized.length >= 20 && matchedPhrases.length === 0

  let statusLabel = 'Pass · Voice gate clear'
  if (matchedPhrases.length > 0) {
    statusLabel = `Blocked · ${matchedPhrases.length} slop phrase${matchedPhrases.length > 1 ? 's' : ''} found`
  } else if (normalized.length < 20) {
    statusLabel = 'Needs brief · Add at least 20 characters'
  }

  return {
    passed,
    matchedPhrases,
    wordCount: words.length,
    charCount: normalized.length,
    statusLabel,
  }
}

export interface AttestationPreview {
  schema: 'cis.attestation.v1'
  mode: 'local-browser-preview'
  captureMode: string
  humanAuthorRole: string
  models: readonly string[]
  voiceGate: {
    passed: boolean
    flaggedTerms: string[]
    wordCount: number
  }
  channelsPrepared: readonly ChannelId[]
  sha256Digest: string
  note: string
}

export function buildAttestationPreview(params: {
  captureMode: string
  humanAuthorRole: string
  models: readonly string[]
  brief: string
  sha256Digest: string
  channelsPrepared?: readonly ChannelId[]
}): AttestationPreview {
  const audit = auditBrandVoice(params.brief)
  return {
    schema: 'cis.attestation.v1',
    mode: 'local-browser-preview',
    captureMode: params.captureMode,
    humanAuthorRole: params.humanAuthorRole,
    models: params.models,
    voiceGate: {
      passed: audit.passed,
      flaggedTerms: audit.matchedPhrases,
      wordCount: audit.wordCount,
    },
    channelsPrepared: params.channelsPrepared ?? ['article', 'linkedin', 'bluesky', 'newsletter'],
    sha256Digest: params.sha256Digest,
    note: 'Local browser preview only. Production signature verification (@cis/verify) is on the CIS roadmap.',
  }
}
