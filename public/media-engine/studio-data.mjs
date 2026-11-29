export const packs = [
  {
    "id": "campaign",
    "name": "Brand campaign",
    "code": "CAM",
    "ratio": "16:9",
    "brief": "Establish one recognizable world for a campaign. Produce a flagship scene, a human-scale story frame, and a crop-safe placement.",
    "constraints": [
      "One visual motif",
      "Preserve brand palette",
      "Reserve copy space"
    ],
    "shots": [
      "Flagship key art",
      "Human-scale story",
      "Placement study"
    ],
    "prompt": "Photograph the campaign’s promise as a tangible scene. Specify a physically believable focal object, scene geography, lens, lighting and visible materials. Place the subject on a third and leave clean type space. Use the supplied brand palette. No placeholder text, extra logos or invented claims.",
    "outputs": [
      "16:9 campaign key art",
      "4:5 feed crop",
      "9:16 placement"
    ],
    "review": [
      "Keep the motif readable at 320 px.",
      "Verify headline clearance and approved palette."
    ]
  },
  {
    "id": "character",
    "name": "Cinematic character",
    "code": "CHR",
    "ratio": "3:2",
    "brief": "Keep the identity stable across an establishing frame, a profile and a prop interaction using an approved identity image.",
    "constraints": [
      "Lock silhouette",
      "Lock wardrobe and props",
      "Review every continuity change"
    ],
    "shots": [
      "Establishing frame",
      "Character profile",
      "Prop interaction"
    ],
    "prompt": "Use the approved identity reference for face, silhouette, costume and scale. Change framing and action only as directed. Specify the camera axis, prop contact and physically motivated light. Preserve identifying shapes, materials and colors. Keep new variants in review until continuity is checked.",
    "outputs": [
      "3:2 establishing still",
      "4:5 identity frame",
      "5 s motion study"
    ],
    "review": [
      "Compare face, silhouette and wardrobe against the approved identity master.",
      "Confirm prop contact and lighting direction across shots."
    ]
  },
  {
    "id": "editorial",
    "name": "Editorial illustration",
    "code": "EDT",
    "ratio": "4:3",
    "brief": "Translate a sourced editorial argument into one visual metaphor with a lead frame, an alternate and an in-article detail.",
    "constraints": [
      "Ground visual in source",
      "Preserve headline space",
      "Avoid false documentary cues"
    ],
    "shots": [
      "Lead image",
      "Alternate metaphor",
      "Article detail"
    ],
    "prompt": "Illustrate the supplied editorial thesis through one specific photographed or drawn metaphor. Build depth through three deliberate planes and constrain contrast to the insight. Keep the top-left clear for a headline. Do not depict an invented event as documentary evidence.",
    "outputs": [
      "16:9 article header",
      "4:3 body illustration",
      "Square newsletter insert"
    ],
    "review": [
      "Check the metaphor against the source thesis.",
      "Check that the image cannot be mistaken for documentary evidence."
    ]
  },
  {
    "id": "product",
    "name": "Product imagery",
    "code": "PRD",
    "ratio": "1:1",
    "brief": "Show a verified product master in a clean PDP frame, a detail and an in-use scene.",
    "constraints": [
      "Match uploaded master",
      "Preserve shape and labels",
      "Check composition against SKU"
    ],
    "shots": [
      "PDP hero",
      "Material detail",
      "In-use scene"
    ],
    "prompt": "Use the supplied approved product master. Lock silhouette, marks, component placement and material finish. Describe surface, lens and physical reflection. Produce a clean composition with a realistic contact shadow. Never render invented product logos, certifications or features.",
    "outputs": [
      "1:1 PDP image",
      "4:5 PDP detail",
      "16:9 product context"
    ],
    "review": [
      "Match geometry and finish against the verified product master.",
      "Inspect logo, labels, contact shadow and claim accuracy."
    ]
  },
  {
    "id": "social",
    "name": "Social series",
    "code": "SOC",
    "ratio": "9:16",
    "brief": "Adapt a selected master into vertical, square and wide deliverables with platform-safe placement.",
    "constraints": [
      "Preserve focal subject",
      "Check platform safe areas",
      "Use approved captions"
    ],
    "shots": [
      "Vertical opener",
      "Square crop",
      "End frame"
    ],
    "prompt": "Translate the approved master into a vertical social composition with the key subject in the center safe area and readable negative space for future captions. Retain the visual motif and palette. Keep edges legible on a small screen and specify the first-frame focal point.",
    "outputs": [
      "9:16 opening frame",
      "1:1 feed still",
      "4:5 campaign crop"
    ],
    "review": [
      "Check focal placement and safe areas at mobile width.",
      "Review every export with the approved caption."
    ]
  },
  {
    "id": "launch",
    "name": "Digital product launch",
    "code": "LCH",
    "ratio": "16:9",
    "brief": "Create launch key art, a product-context visual and a share card for a real release.",
    "constraints": [
      "Use supplied release facts",
      "Track each target",
      "Verify reference and usage rights"
    ],
    "shots": [
      "Launch key art",
      "Product context",
      "Share card"
    ],
    "prompt": "Create a flagship visual around the actual release promise. Use approved product screenshots when showing features. Build a vivid scene with cinematic depth and a clear subject, keeping copy zones empty. Specify the frame’s relationship to the landing page and social derivative.",
    "outputs": [
      "16:9 launch hero",
      "4:5 feature image",
      "1200×630 share card"
    ],
    "review": [
      "Verify every visible product claim against the release facts.",
      "Check CTA space and confirm output rights by channel."
    ]
  }
]

export const samples = [
  {
    "id": "signal",
    "title": "The Return Signal",
    "subtitle": "Cinematic short",
    "meta": "A cartographer reaches the shore",
    "pack": "character",
    "images": [
      {
        "id": "signal-wide",
        "title": "The aperture",
        "caption": "Establishing frame",
        "src": "./art/return-signal.webp",
        "width": 1536,
        "height": 1024,
        "alt": "A copper aperture embedded in a basalt coast at dawn",
        "rights": "sample-preview",
        "origin": "OpenAI ImageGen"
      },
      {
        "id": "signal-profile",
        "title": "The cartographer",
        "caption": "Continuity study",
        "src": "./art/cartographer.webp",
        "width": 1536,
        "height": 1024,
        "alt": "Cartographer in rust fieldwear near a copper structure",
        "rights": "sample-preview",
        "origin": "OpenAI ImageGen"
      }
    ]
  },
  {
    "id": "mythic",
    "title": "Mythic Commons",
    "subtitle": "Arcanea collection",
    "meta": "Published creatures from the visual library",
    "pack": "editorial",
    "images": [
      {
        "id": "phoenix",
        "title": "Phoenix",
        "caption": "Published Arcanea sample",
        "src": "https://res.cloudinary.com/alljsqnj/image/upload/v1787233842/arcanea/bestiary/mythic-commons/volume-01/published/phoenix.webp",
        "sourceUrl": "https://res.cloudinary.com/alljsqnj/image/upload/v1787233842/arcanea/bestiary/mythic-commons/volume-01/published/phoenix.webp",
        "width": 1024,
        "height": 1536,
        "alt": "Phoenix from Arcanea Mythic Commons",
        "rights": "source-display",
        "origin": "Cloudinary / Arcanea"
      },
      {
        "id": "selkie",
        "title": "Selkie",
        "caption": "Published Arcanea sample",
        "src": "https://res.cloudinary.com/alljsqnj/image/upload/v1787233838/arcanea/bestiary/mythic-commons/volume-01/published/selkie.webp",
        "sourceUrl": "https://res.cloudinary.com/alljsqnj/image/upload/v1787233838/arcanea/bestiary/mythic-commons/volume-01/published/selkie.webp",
        "width": 1024,
        "height": 1536,
        "alt": "Selkie from Arcanea Mythic Commons",
        "rights": "source-display",
        "origin": "Cloudinary / Arcanea"
      },
      {
        "id": "griffin",
        "title": "Griffin",
        "caption": "Published Arcanea sample",
        "src": "https://res.cloudinary.com/alljsqnj/image/upload/v1787233835/arcanea/bestiary/mythic-commons/volume-01/published/griffin.webp",
        "sourceUrl": "https://res.cloudinary.com/alljsqnj/image/upload/v1787233835/arcanea/bestiary/mythic-commons/volume-01/published/griffin.webp",
        "width": 1024,
        "height": 1536,
        "alt": "Griffin from Arcanea Mythic Commons",
        "rights": "source-display",
        "origin": "Cloudinary / Arcanea"
      }
    ]
  },
  {
    "id": "terracotta",
    "title": "Terracotta No. 1",
    "subtitle": "Product study",
    "meta": "A material and light study for an unbranded ceramic mug",
    "pack": "product",
    "images": [
      {
        "id": "terracotta-profile",
        "title": "Morning side light",
        "caption": "Product draft",
        "src": "./art/terracotta-mug.webp",
        "width": 1024,
        "height": 1024,
        "alt": "Terracotta mug on a dark slate surface in warm side light",
        "rights": "sample-preview",
        "origin": "FLUX.1 schnell / Workers AI"
      }
    ]
  }
]
