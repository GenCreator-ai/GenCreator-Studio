# GenCreator Media Engine release evidence

29 November 2026

[Live Cloudflare preview](https://gencreator-media-engine.frankxai.workers.dev/)

## Deployment

Cloudflare Worker gencreator-media-engine, version f1d1fe7e-401d-4571-b3f2-dbf1cc3aa8a1. The app uses the existing creator-command-media R2 bucket and a dedicated SQLite Durable Object. Original media and test receipts are scoped to the workspace prefix. The public delivery surface lists exactly six display derivatives. Arcanea mirrors were made from the three already published Cloudinary derivatives. The authenticated Returning Dawn originals are outside the preview.

The review build uses two original ImageGen frames in The Return Signal and a separately generated Workers AI frame in Terracotta No. 1. Original studio samples and display assets carry their provenance, usage designation and revision restrictions.

Temporary benchmark credentials were removed. Public configuration exposes no operator token, paid provider access or checkout link. The demo persists drafts in the current browser tab. Private operator provisioning, live billing and hosted entitlements require configuration.

## Runtime verification

| Check | Observed result |
| --- | --- |
| Collection and brand constraints | A new product-study collection and an immutable direction revision were saved in the deployed Durable Object. |
| Asset ingestion | The private 103,806-byte WebP reference round-tripped byte for byte. |
| Signed delivery | The exact reviewed digest downloaded successfully and the link returned HTTP 404 when approval was revoked. |
| Anonymous reads | Unauthenticated private asset requests returned HTTP 401. |
| Worker budget | The final comparison ledger booked 4,700 µUSD of conservative commitments, 0 µUSD of reservations and one accepted frame. |
| Automated contracts | Ten Node tests checked approval, rights, scope, integrity, admission, idempotency, expiry, direction, provider failure and cancellation. |
| Starter build | Next.js production build and TypeScript completed. ESLint returned no errors and one pre-existing warning in the estate scanner. |
| Live UI | Chromium exercised comparison, all three galleries, six packs, collection creation, revisions and manifest download at 375, 768 and 1440 CSS px. Each viewport matched the document width and generated zero uncaught JavaScript errors. |

## Workers AI benchmark

Cloudflare Billing Support case 02433357 confirmed that eligible Workers AI usage counted against the account’s $2,500 startup sub-cap before December 1, 00:00 UTC. The provider invoice was unavailable to this connection. The runtime below records a commitment ceiling, which is distinct from invoice cost.

| Trial | Result | Budget commitment |
| --- | --- | ---: |
| FLUX.1 schnell, cinematic still | The deployed binding rejected the seed field. The adapter now omits it. | $0.0012 |
| FLUX.2 klein 4B, cinematic still | The provider returned a content flag and supplied no image. | $0.0023 |
| FLUX.1 schnell, product still | 1,024 × 1,024 JPEG, 320,494 bytes. Accepted for the product-study gallery. The background and hard shadow limit its use as a canonical catalog master. | $0.0012 |

The accepted run estimated $0.001056 at current list price before grants or free allocation. The conservative upper bound per accepted frame, including the two failed attempts, was $0.0047. These trials did not yield a comparable pair of images, so they do not rank the two models.

## Provider verification boundaries

The Workers AI image catalog exposed six Cloudflare-hosted image model entries. The Wan 2.6 adapter implements submit, status, provider cancellation and verified media retrieval. Its cancellation and failure paths were exercised with fixtures. A live video run requires a confirmed API billing cap, valid CDN host configuration and commercial plan terms. The director suggestion route also passed fixture verification. OpenArt, ElevenLabs and Cloudinary remain relevant specialist tools. Existing provider balances and private references are deliberately absent from this public release record.

## Sample provenance

| Display asset | Source | SHA-256 of served WebP |
| --- | --- | --- |
| The aperture | OpenAI ImageGen, original establishing frame | 404a7bc39af08a88e5916a57b581722276864e7458607591ad9c9e37d0ad7f0c |
| The cartographer | OpenAI ImageGen, original companion still | 37bd1f39042bfa462a30f12255982fbdb35588f70d726df796eb388b75b8bd7c |
| Morning side light | Cloudflare Workers AI, FLUX.1 schnell, eight steps | d56da1a3aec6f80486c97c67ceefed53521ea194056d54515dfc606ec09a6a55 |

## Visual direction

The visual workspace uses a screening-room layout. The media stage holds the main visual hierarchy, the direction thread and approval controls stay adjacent, and the frame strip provides immediate navigation. A light contact-sheet layout would make thumbnails interchangeable at the expense of cinematic review. A timeline-first layout would suit editing after footage ingest but would make direction and image selection slower. The delivered dark design serves framing, material and lighting comparison.

The accessibility pass corrected nesting of frame captions, keyboard focus after a workflow selection and touch targets on mobile. The browser comparison exposed broken third-party thumbnails in the local environment, so the live route uses the published display mirrors. Asset bytes for each hero are below 160 KB. Time-to-interactive and field Core Web Vitals were outside this pass.

Primary references include the [Cloudflare Workers AI model catalog](https://developers.cloudflare.com/workers-ai/models/), [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/), [Higgsfield Wan 2.6 API](https://open.higgsfield.ai/models/wan/v2.6/image-to-video/api-reference) and [Vercel Web Interface Guidelines](https://vercel.com/design/guidelines).
