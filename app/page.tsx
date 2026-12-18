import Link from 'next/link'
import { CopyCommand } from '@/components/studio-landing/CopyCommand'
import { PipelineWorkbench } from '@/components/studio-landing/PipelineWorkbench'

const SIX_LAYERS = [
  {
    layer: '01 · Protocol',
    name: '@cis/protocol',
    status: 'Specified upstream',
    summary: 'Typed CreatorPack schema bridging any markdown repo or coding harness with distribution adapters.',
  },
  {
    layer: '02 · Capture',
    name: 'Brief & voice intake',
    status: 'Included in template',
    summary: 'Accept pasted notes, voice dictation, diffs, or research briefs with zero server LLM keys required.',
  },
  {
    layer: '03 · Voice gate',
    name: '@cis/voice',
    status: 'Preview in workbench',
    summary: 'Deterministic slop-phrase and claim-check boundary run before L4 human approval.',
  },
  {
    layer: '04 · Distribution',
    name: 'Channel adapters',
    status: 'Adapter pattern',
    summary: 'Format one vetted source for longform articles, LinkedIn, Bluesky, and newsletter digests.',
  },
  {
    layer: '05 · Attestation',
    name: 'cis.attestation.v1',
    status: 'SHA-256 preview here · @cis/verify on roadmap',
    summary: 'Record human role, assisting workspaces, and content hash alongside every published artifact.',
  },
  {
    layer: '06 · Learning',
    name: 'Vault feedback loop',
    status: 'Local Git workflow',
    summary: 'Keep prompts, edits, and publishing history in your own repository rather than a rented feed.',
  },
] as const

const CLONE_COMMAND =
  'git clone https://github.com/frankxai/GenCreator-Studio.git && cd GenCreator-Studio && pnpm install && pnpm dev'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-void text-ink">
      {/* Minimal sticky navigation */}
      <header className="sticky top-0 z-40 border-b border-border bg-void/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-tech-primary/40 bg-tech-primary/10 font-mono text-xs font-semibold text-tech-primary">
              GC
            </span>
            <span className="truncate font-display text-sm font-semibold text-ink sm:text-base">
              GenCreator Studio
            </span>
            <span className="hidden rounded-full border border-border-strong bg-space px-2.5 py-0.5 font-mono text-xs text-ink-muted sm:inline-block">
              v0.1.0-alpha · MIT
            </span>
          </div>

          <nav aria-label="Primary navigation" className="flex items-center gap-2 sm:gap-5">
            <a
              href="#workbench"
              className="hidden text-sm text-ink-muted hover:text-ink md:inline-block"
            >
              Workbench
            </a>
            <a
              href="#architecture"
              className="hidden text-sm text-ink-muted hover:text-ink md:inline-block"
            >
              CIS layers
            </a>
            <a
              href="#quickstart"
              className="hidden text-sm text-ink-muted hover:text-ink md:inline-block"
            >
              Quickstart
            </a>
            <Link
              href="/studio"
              className="pressable rounded-lg border border-border-strong bg-space px-3 py-1.5 text-xs font-medium text-ink hover:border-tech-primary hover:text-tech-primary sm:text-sm"
            >
              Open studio
            </Link>
            <Link
              href="https://github.com/frankxai/GenCreator-Studio"
              target="_blank"
              rel="noreferrer"
              className="pressable hidden rounded-lg bg-tech-primary px-3.5 py-1.5 text-xs font-semibold text-void hover:bg-tech-secondary sm:inline-block sm:text-sm"
            >
              GitHub
            </Link>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-12 sm:px-6 md:gap-24 md:py-20"
      >
        {/* 2-Second First Read Hero */}
        <section className="flex flex-col gap-6 border-b border-border pb-12 md:pb-16">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full border border-tech-primary/40 bg-tech-primary/10 px-3 py-1 font-mono text-xs text-tech-primary">
              Zero-env MIT Next.js template
            </span>
            <span className="font-mono text-xs text-ink-muted">
              Creator Intelligence System (CIS) reference surface
            </span>
          </div>

          <h1 className="max-w-4xl font-display text-4xl font-bold leading-[1.1] tracking-tight text-ink sm:text-5xl md:text-6xl">
            Turn one verified brief into multi-channel work you own.
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
            GenCreator Studio gives independent builders and technical teams a deployable publishing
            face over Git-backed briefs. Write in Claude Code, Codex, Cursor, or plain Markdown —
            audit brand voice locally, adapt channel drafts, and inspect SHA-256 attestation receipts.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="#workbench"
              className="pressable rounded-xl bg-tech-primary px-5 py-3 text-sm font-semibold text-void hover:bg-tech-secondary"
            >
              Test pipeline workbench
            </a>
            <Link
              href="/studio"
              className="pressable rounded-xl border border-border-strong bg-space px-5 py-3 text-sm font-medium text-ink hover:border-tech-primary hover:text-tech-primary"
            >
              Launch /studio view
            </Link>
            <Link
              href="https://github.com/frankxai/GenCreator-Studio/blob/main/DEPLOY.md"
              target="_blank"
              rel="noreferrer"
              className="pressable rounded-xl border border-border-strong bg-void px-5 py-3 text-sm font-medium text-ink-muted hover:border-ink-subtle hover:text-ink"
            >
              Read DEPLOY.md →
            </Link>
          </div>

          {/* Grounded technical facts strip — zero fake stats or vanity counters */}
          <dl className="mt-4 grid grid-cols-1 gap-4 border-t border-border pt-6 sm:grid-cols-3">
            <div>
              <dt className="font-mono text-xs text-ink-subtle">Runtime requirement</dt>
              <dd className="mt-1 text-sm font-medium text-ink">
                Renders with 0 server env vars
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-ink-subtle">Authoring model</dt>
              <dd className="mt-1 text-sm font-medium text-ink">
                Bring your own agent workspace
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-ink-subtle">Code & license</dt>
              <dd className="mt-1 text-sm font-medium text-ink">
                Next.js 16 + Tailwind v4 · MIT
              </dd>
            </div>
          </dl>
        </section>

        {/* Core 3-step loop */}
        <section aria-label="Core studio workflow" className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <WorkflowCard
            step="01"
            title="Capture"
            body="Start from voice dictation, research notes, release diffs, or Markdown files in your own repo."
          />
          <WorkflowCard
            step="02"
            title="Author + gate"
            body="Draft in your existing workspace and run deterministic banned-phrase checks before human sign-off."
          />
          <WorkflowCard
            step="03"
            title="Adapt + attest"
            body="Prepare channel-native drafts alongside a SHA-256 payload naming author role and model assists."
          />
        </section>

        {/* Live Interactive CIS Pipeline Workbench */}
        <PipelineWorkbench />

        {/* Honest Six-Layer CIS Architecture Breakdown */}
        <section id="architecture" aria-labelledby="architecture-heading" className="flex flex-col gap-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="mb-2 font-mono text-xs text-tech-primary">Architecture & boundaries</p>
              <h2 id="architecture-heading" className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                Six layers of the Creator Intelligence System
              </h2>
            </div>
            <Link
              href="https://github.com/frankxai/creator-intelligence-system"
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium text-tech-primary underline-offset-4 hover:underline"
            >
              Inspect CIS specification on GitHub →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SIX_LAYERS.map((item) => (
              <article
                key={item.layer}
                className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-space p-5"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-ink-subtle">{item.layer}</span>
                    <span className="rounded-md border border-border-strong bg-elevated px-2 py-0.5 font-mono text-xs text-ink-muted">
                      {item.status}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-ink">{item.name}</h3>
                  <p className="text-sm leading-relaxed text-ink-muted">{item.summary}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Self-host & template deploy quickstart */}
        <section
          id="quickstart"
          aria-labelledby="quickstart-heading"
          className="rounded-2xl border border-border-strong bg-space p-6 sm:p-8"
        >
          <div className="mb-5 flex flex-col gap-2">
            <p className="font-mono text-xs text-tech-primary">Deploy your own</p>
            <h2 id="quickstart-heading" className="font-display text-2xl font-semibold text-ink">
              Boot the template locally in under a minute
            </h2>
            <p className="max-w-2xl text-sm text-ink-muted">
              No hidden SaaS lock-in or mandatory API keys. Customize brand tokens in Tailwind, keep
              briefs inside Git, and connect optional channel credentials only when you publish.
            </p>
          </div>

          <CopyCommand command={CLONE_COMMAND} />

          <div className="mt-5 flex flex-wrap gap-3 text-sm">
            <Link
              href="https://github.com/frankxai/GenCreator-Studio"
              target="_blank"
              rel="noreferrer"
              className="pressable rounded-lg border border-border-strong bg-elevated px-4 py-2 text-ink hover:border-tech-primary hover:text-tech-primary"
            >
              Browse repository
            </Link>
            <Link
              href="https://github.com/frankxai/GenCreator-Studio/blob/main/DEPLOY.md"
              target="_blank"
              rel="noreferrer"
              className="pressable rounded-lg border border-border-strong bg-void px-4 py-2 text-ink-muted hover:border-ink-subtle hover:text-ink"
            >
              Deployment checklist
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-void">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-8 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            MIT licensed · Built by{' '}
            <Link
              href="https://frankx.ai"
              target="_blank"
              rel="noreferrer"
              className="text-tech-primary underline-offset-4 hover:underline"
            >
              Frank Riemer
            </Link>{' '}
            · Part of the Starlight ecosystem
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="https://github.com/frankxai/creator-intelligence-system"
              target="_blank"
              rel="noreferrer"
              className="text-ink-muted hover:text-tech-primary"
            >
              CIS
            </Link>
            <Link
              href="https://github.com/frankxai/Starlight-Intelligence-System"
              target="_blank"
              rel="noreferrer"
              className="text-ink-muted hover:text-tech-primary"
            >
              SIS
            </Link>
            <Link
              href="https://github.com/frankxai/library-os"
              target="_blank"
              rel="noreferrer"
              className="text-ink-muted hover:text-tech-primary"
            >
              Library OS
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

function WorkflowCard({ step, title, body }: { step: string; title: string; body: string }) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border bg-space p-6">
      <span className="font-mono text-xs tracking-wider text-tech-primary">{step}</span>
      <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
      <p className="text-sm leading-relaxed text-ink-muted">{body}</p>
    </article>
  )
}
