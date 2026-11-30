'use client'

import { useEffect, useId, useRef, useState } from 'react'
import {
  SAMPLE_BRIEFS,
  auditBrandVoice,
  buildAttestationPreview,
  type ChannelId,
} from '@/lib/studio-attestation'

const CHANNELS: readonly { id: ChannelId; label: string }[] = [
  { id: 'article', label: 'Longform post' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'bluesky', label: 'Bluesky' },
  { id: 'newsletter', label: 'Newsletter' },
]

async function computeSha256Hex(input: string): Promise<string> {
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const bytes = new TextEncoder().encode(input)
    const digestBuffer = await globalThis.crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(digestBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }
  return 'webcrypto-unavailable-in-context'
}

const DEFAULT_SAMPLE = SAMPLE_BRIEFS[0]!;

export function PipelineWorkbench() {
  const [selectedSampleId, setSelectedSampleId] = useState<string>(DEFAULT_SAMPLE.id)
  const [briefText, setBriefText] = useState<string>(DEFAULT_SAMPLE.brief)
  const [activeChannel, setActiveChannel] = useState<ChannelId>('article')
  const [shaDigest, setShaDigest] = useState<string>('computing-sha256-preview...')
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')

  const baseId = useId()
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const activeSample = SAMPLE_BRIEFS.find((s) => s.id === selectedSampleId) ?? DEFAULT_SAMPLE
  const voiceAudit = auditBrandVoice(briefText)

  useEffect(() => {
    let cancelled = false
    void computeSha256Hex(`${activeSample.id}:${briefText}`).then((hex) => {
      if (!cancelled) setShaDigest(hex)
    })
    return () => {
      cancelled = true
    }
  }, [activeSample.id, briefText])

  const receipt = buildAttestationPreview({
    captureMode: activeSample.captureMode,
    humanAuthorRole: activeSample.humanAuthorRole,
    models: activeSample.models,
    brief: briefText,
    sha256Digest: shaDigest,
  })

  function handleSelectPreset(presetId: string) {
    const found = SAMPLE_BRIEFS.find((s) => s.id === presetId)
    if (!found) return
    setSelectedSampleId(found.id)
    setBriefText(found.brief)
    setCopyState('idle')
  }

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % CHANNELS.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + CHANNELS.length) % CHANNELS.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = CHANNELS.length - 1

    if (nextIndex !== null) {
      const nextChannel = CHANNELS[nextIndex]
      if (nextChannel) {
        event.preventDefault()
        setActiveChannel(nextChannel.id)
        tabRefs.current[nextIndex]?.focus()
      }
    }
  }

  async function handleCopyReceipt() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(receipt, null, 2))
      setCopyState('copied')
      setTimeout(() => setCopyState('idle'), 2000)
    } catch {
      setCopyState('failed')
    }
  }

  return (
    <section
      id="workbench"
      aria-labelledby={`${baseId}-heading`}
      className="rounded-2xl border border-border-strong bg-space p-5 sm:p-8"
    >
      <div className="mb-6 flex flex-col gap-3 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-2 font-mono text-xs tracking-wider text-tech-primary">
            Interactive CIS pipeline preview
          </p>
          <h2 id={`${baseId}-heading`} className="font-display text-2xl font-semibold text-ink sm:text-3xl">
            Inspect the voice gate and attestation payload
          </h2>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Sample creator briefs">
          {SAMPLE_BRIEFS.map((sample) => {
            const active = sample.id === activeSample.id
            return (
              <button
                key={sample.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectPreset(sample.id)}
                className={`pressable rounded-lg border px-3 py-2 text-xs font-medium ${
                  active
                    ? 'border-tech-primary bg-tech-primary/15 text-tech-primary'
                    : 'border-border-strong bg-elevated text-ink-muted hover:border-ink-subtle hover:text-ink'
                }`}
              >
                {sample.captureMode}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Capture & Real-time Voice Audit */}
        <div className="flex flex-col gap-4 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={`${baseId}-brief`} className="text-sm font-medium text-ink">
              Source brief ({activeSample.title})
            </label>
            <span className="font-mono text-xs text-ink-subtle">
              {voiceAudit.wordCount} words
            </span>
          </div>

          <textarea
            id={`${baseId}-brief`}
            value={briefText}
            onChange={(e) => {
              setBriefText(e.target.value)
              setCopyState('idle')
            }}
            rows={4}
            maxLength={1200}
            className="w-full rounded-xl border border-border-strong bg-void p-3.5 text-sm leading-relaxed text-ink placeholder:text-ink-subtle"
            placeholder="Paste notes or edit this brief to test @cis/voice slop checks..."
          />

          <div
            className={`rounded-xl border p-3.5 text-xs ${
              voiceAudit.passed
                ? 'border-tech-primary/40 bg-tech-primary/10 text-ink'
                : 'border-soul-primary/50 bg-soul-primary/10 text-ink'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono font-medium">
                @cis/voice check: {voiceAudit.statusLabel}
              </span>
              <span className="font-mono text-ink-muted">No LLM call required</span>
            </div>
            {voiceAudit.matchedPhrases.length > 0 ? (
              <p className="mt-2 text-ink-muted">
                Flagged terms: {voiceAudit.matchedPhrases.join(', ')}. Replace abstract hype with exact mechanisms.
              </p>
            ) : (
              <p className="mt-2 text-ink-muted">
                Edit the brief above to test @cis/voice: abstract hype phrases are blocked immediately before L4 approval.
              </p>
            )}
          </div>

          {/* Instant keyboard-accessible Channel Output Preview (no tab-switch transition lag) */}
          <div className="rounded-xl border border-border-strong bg-void p-4">
            <div
              role="tablist"
              aria-label="Adapted channel outputs"
              className="mb-3 flex flex-wrap gap-1.5 border-b border-border pb-3"
            >
              {CHANNELS.map((ch, idx) => {
                const selected = ch.id === activeChannel
                return (
                  <button
                    key={ch.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el
                    }}
                    id={`${baseId}-tab-${ch.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`${baseId}-panel-${ch.id}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActiveChannel(ch.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`rounded-md px-2.5 py-1.5 font-mono text-xs ${
                      selected
                        ? 'bg-elevated text-tech-primary ring-1 ring-tech-primary/50'
                        : 'text-ink-muted hover:bg-space hover:text-ink'
                    }`}
                  >
                    {ch.label}
                  </button>
                )
              })}
            </div>

            {CHANNELS.map((ch) => (
              <div
                key={ch.id}
                id={`${baseId}-panel-${ch.id}`}
                role="tabpanel"
                aria-labelledby={`${baseId}-tab-${ch.id}`}
                hidden={ch.id !== activeChannel}
              >
                <pre className="whitespace-pre-wrap font-body text-xs leading-relaxed text-ink-muted sm:text-sm">
                  {activeSample.outputs[ch.id]}
                </pre>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Live SHA-256 Attestation Preview */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-border-strong bg-void p-4 sm:p-5 lg:col-span-6">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-tech-secondary">
                cis.attestation.v1 (browser preview)
              </span>
              <button
                type="button"
                onClick={handleCopyReceipt}
                className="pressable rounded-lg border border-border-strong bg-elevated px-3 py-1.5 font-mono text-xs text-ink hover:border-tech-primary hover:text-tech-primary"
              >
                {copyState === 'copied' ? 'Copied JSON' : 'Copy payload'}
              </button>
            </div>
            <pre className="max-h-[22rem] overflow-auto rounded-lg border border-border bg-space p-3.5 font-mono text-xs leading-relaxed text-ink-muted">
              {JSON.stringify(receipt, null, 2)}
            </pre>
          </div>

          <div className="flex flex-col gap-1 border-t border-border pt-3 text-xs text-ink-subtle">
            <p>
              SHA-256 digest updates live in your browser via Web Crypto. No brief text leaves this page.
            </p>
            <p role="status" aria-live="polite" className="min-h-[1rem] text-tech-primary">
              {copyState === 'copied' && 'Attestation JSON preview copied.'}
              {copyState === 'failed' && 'Clipboard unavailable — copy directly from the preview panel.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
