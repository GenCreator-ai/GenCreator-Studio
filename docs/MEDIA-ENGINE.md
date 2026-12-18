# GenCreator Media Engine

The preview opens from GenCreator Studio at `/studio` and directly at `/media-engine/index.html`. The Cloudflare runtime uses the same visual workspace and a single operator workspace. The existing Studio template remains MIT. The six workflow packs and three sample collections are included in `public/media-engine/studio-data.mjs`.

## Review flow

Open a project and select a frame. Pin a reference, then direct the shot from beneath the viewport. A direction such as “Pan left on a 50 mm lens for six seconds, framed in 9:16” produces a proposal with editable camera values. Apply it to the frame, preview the aspect crop and rehearse the move on the still. Use the shot list to review settings across the sequence and export the manifest with camera plans, references, direction revisions and review notes.

The public preview extracts supported camera values locally and keeps projects and selections in the current tab. A configured operator may request one model suggestion per saved revision. The director renders a validated catalog of shot and direction cards using the typed tool-result pattern from [OpenGenerativeUI](https://github.com/CopilotKit/OpenGenerativeUI) and the component catalog approach from [json-render](https://github.com/vercel-labs/json-render). Shot cards apply only supported settings. Render admission remains an explicit operator action.

In an operator deployment, connect with the workspace token. Import an owned image into the active collection and review the exact digest. The video model and character or product workflows require an approved still. Use the queue to reserve a batch of one to three outputs. Canceling a batch releases unsubmitted reservations and requests cancellation of an in-flight video where the provider permits it. A submitted request retains its conservative commitment. A completed output may be selected for use and delivered via a ten-minute original link or a WebP crop. The engine records the declared commercial destination against the master hash. Accepting a generated output updates the cost-per-accepted-asset upper bound. USD commitments must be reconciled against the provider invoice.

## Existing systems

- [GenCreator Studio](https://github.com/GenCreator-ai/GenCreator-Studio) holds the customer-facing creative template and recording-console issue.
- [Starlight Creator Command](https://github.com/frankxai/starlight-creator-command) owns editorial and evidence-bound cinematic workflows. Its existing private `creator-command-media` bucket can host the Media Engine objects under a separate prefix.
- [Visual Intelligence OS](https://github.com/frankxai/visual-intelligence) records catalog origins and rights. The Engine emits provenance sidecars with IDs, content hashes, provider, prompt, revision and original reference digest. Catalog ingestion has its own owner and must be validated for the destination catalog.
- [Creator Command #27](https://github.com/frankxai/starlight-creator-command/issues/27) governs the unresolved canon replay versus regeneration decision. The Engine’s generic character sample uses explicitly approved references. Canonical Arcanea material needs an externally verified approval before import.
- Arcanea Mythic Commons uses already-published Cloudinary display derivatives. Authenticated Returning Dawn originals were found in the catalog and are kept out of the public samples.

## Setup

```sh
pnpm install --frozen-lockfile
pnpm dev
node --test tests/*.test.mjs
```

Use the included REST deployer with a Cloudflare token scoped to Workers Scripts Write and the target R2 bucket. Choose an existing private bucket. First deploy with an unused Worker name, or redeploy the same Media Engine Worker. The first deployment applies the SQLite Durable Object migration. The Worker exposes only the two explicitly included static preview images from R2. Use the Cloudflare secret manager for `MEDIA_TOKEN`, `MEDIA_SIGNING_KEY` and any provider key. Give the signing key at least 32 random bytes and use a distinct operator token. Keep an owner-only credential per independent deployment.

```sh
CLOUDFLARE_ACCOUNT_ID=... MEDIA_R2_BUCKET=... MEDIA_WORKER_NAME=... \
  MEDIA_ENABLE_WORKERS_DEV=true node scripts/deploy-media-engine.mjs
```

Pass `CLOUDFLARE_API_TOKEN` through your shell's secret manager. Provision `MEDIA_PUBLIC_ORIGIN` as the intended HTTPS origin. The deployer reuses existing secret bindings and replaces plain-text settings from its supplied variables. `MEDIA_WORKSPACE` defaults to `gencreator`. Changing that value selects a distinct metadata desk, asset prefix and budget ledger. Retries with the same admitted batch ID replay the receipt when the request is unchanged. Arcanea's catalog uses published Cloudinary derivatives. Set `MEDIA_MIRROR_ARCANEA=true` to copy those three display derivatives into the chosen R2 preview prefix.

| Route | Activation |
| --- | --- |
| FLUX.2 klein 4B | Bind Workers AI and set `MEDIA_IMAGE_ENABLED=true`, a positive integer `MEDIA_MAX_MICRO_USD` and UTC `MEDIA_ENABLE_UNTIL`. Generates 1024² stills with up to one approved reference. |
| FLUX.1 schnell | Same bounded Workers AI configuration. Draft stills use eight steps and accept text prompts. |
| Director suggestions | Set `MEDIA_DIRECTION_ENABLED=true` with a valid budget policy. Each request uses Llama 3.3 70B on the current revision, up to 4,000 bytes of context and 240 output tokens, with a reserve of $0.004. A suggestion is recorded against its revision and requires editorial review. |
| Higgsfield Wan 2.6 | Set an API key as `MEDIA_HIGGS_KEY`. Set a verified upper bound per 5-second 720p request in integer USD micros as `MEDIA_HIGGS_MAX_MICRO_USD`, plus `MEDIA_HIGGS_CDN_HOSTS`, signing key and public origin. Enable `MEDIA_HIGGS_COMMERCIAL` only after commercial terms are verified. Verify the exact CDN hosts of the provider account. |
| OpenArt and ElevenLabs | The connected catalogs are useful for manual specialist production. A commercial plan and invoice-based cap are needed before adding these billable runtime adapters. |
| Cloudinary | The starter references approved published display derivatives. Private ingestion and original delivery run through the scoped R2 path. |

A future cutoff and positive budget are required for dispatch. Rotate or clear the image flag to disable image admission. Expiring the policy stops new submissions. Existing in-flight requests may still complete. Review queue outcomes before retrying any timed-out submission.

## Checkout and commercial packaging

The workspace displays the proposed €149 self-hosted, €399 studio and €29–149 per month hosted offers. The commercial package license is a draft. Set `MEDIA_CHECKOUT_ENABLED=true` and the correct merchant's `MEDIA_CHECKOUT_SELF`, `MEDIA_CHECKOUT_STUDIO` or `MEDIA_CHECKOUT_HOSTED` to vetted Stripe Payment Links after product setup. To sell a hosted subscription, configure a product and entitlement fulfillment in the owning commerce system. The starter's checkout links do not manage fulfillment or entitlements. Run a sandbox purchase and refund before enabling live links.

## Provider and cost evidence

Cloudflare [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) lists 10,000 Neurons per day at no charge and $0.011 per 1,000 above that allowance on Workers Paid. At the November 2026 rates, the benchmark's text-only FLUX.2 klein 4B image costs about $0.001148 at 1024². FLUX.1 schnell at eight steps and four tiles estimates $0.001056. The binding reserves $0.0023 and $0.0012 respectively to enforce conservative ceilings, including supported inputs. Black Forest Labs publishes the [klein 4B weights under Apache 2.0](https://help.bfl.ai/articles/7108141705-can-i-run-or-fine-tune-flux-2-klein-locally). Review the hosted service terms and rights for each input. The Workers AI catalog checked for the estate showed six image models. Video runtime uses the documented [Higgsfield API](https://open.higgsfield.ai/models/wan/v2.6/image-to-video/api-reference).

Cloudflare Billing Support case 02433357 confirmed Starlight's $2,500 Workers AI sub-cap within its startup grant and a December 1, 2026 00:00 UTC cutoff. Use verified post-credit budgets after that time.
