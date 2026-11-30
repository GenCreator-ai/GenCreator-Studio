'use client'

import { useState } from 'react'

export function CopyCommand({ command }: { command: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(command)
      setStatus('copied')
      setTimeout(() => setStatus('idle'), 2000)
    } catch {
      setStatus('failed')
    }
  }

  return (
    <div className="rounded-xl border border-border-strong bg-void p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <code className="overflow-x-auto font-mono text-xs leading-relaxed text-ink sm:text-sm">
          {command}
        </code>
        <button
          type="button"
          onClick={handleCopy}
          className="pressable shrink-0 rounded-lg border border-border-strong bg-elevated px-3.5 py-2 font-mono text-xs text-ink hover:border-tech-primary hover:text-tech-primary"
        >
          {status === 'copied' ? 'Copied' : 'Copy command'}
        </button>
      </div>
      <p role="status" aria-live="polite" className="mt-2 min-h-[1rem] text-xs text-ink-subtle">
        {status === 'copied' && 'Quickstart command copied to clipboard.'}
        {status === 'failed' && 'Clipboard unavailable — select and copy the command above.'}
      </p>
    </div>
  )
}
