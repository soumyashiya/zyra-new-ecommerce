/* Turns the background-removed packshots into the catalogue's cutout assets.

   The nine source renders each arrive on their own supplier backdrop
   (emerald, lilac, coral, amber...), so a grid of them reads as a reseller
   listing rather than one brand. Cutting them out lets the shop paint a
   single brand-owned ground behind every product.

   The matting itself is not done here: the renders are white cartons and
   white pens on saturated gradients with soft shadows and floating
   molecules, and three local approaches all failed on them — a polynomial
   backdrop fit (hero-people.mjs's technique) never converges with the
   molecules and floor in frame, an edge-blocked flood walks straight through
   the cartons' anti-aliased edges, and saturation has no valley to threshold
   on. They were cut with Higgsfield's background remover instead; this script
   takes those PNGs and prepares them for the web.

   Input:  scripts/cutouts-raw/<slug>.png  (RGBA, background already removed)
   Output: src/assets/new-images/cutouts/<slug>.webp

   Run: node scripts/pack-cutouts.mjs [--preview]
*/
import sharp from 'sharp'
import { mkdirSync, readdirSync, writeFileSync, existsSync, statSync } from 'node:fs'

const SRCDIR = process.env.CUTOUT_SRC || 'scripts/cutouts-raw'
const OUTDIR = 'src/assets/new-images/cutouts'
const PREVIEW = process.argv.includes('--preview')
/* Grid cards top out around 420 CSS px, so 900 covers 2x without waste. */
const SIZE = Number(process.env.SIZE ?? 900)

if (!existsSync(SRCDIR)) {
  console.error(`No ${SRCDIR}. Put the background-removed PNGs there first.`)
  process.exit(1)
}

mkdirSync(OUTDIR, { recursive: true })
const files = readdirSync(SRCDIR).filter((f) => f.endsWith('.png')).sort()
const made = []
let before = 0
let after = 0

for (const file of files) {
  const slug = file.replace(/\.png$/, '')
  const src = `${SRCDIR}/${file}`
  const out = `${OUTDIR}/${slug}.webp`

  /* Trim the transparent margin the remover leaves, then pad back to a square
     so every card shares one aspect ratio and the products sit at a
     consistent scale instead of each filling its own box. */
  const trimmed = await sharp(src).trim({ threshold: 2 }).toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = trimmed.info
  const side = Math.max(w, h)

  await sharp(trimmed.data)
    .extend({
      top: Math.round((side - h) / 2),
      bottom: side - h - Math.round((side - h) / 2),
      left: Math.round((side - w) / 2),
      right: side - w - Math.round((side - w) / 2),
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .resize(SIZE, SIZE, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 100, effort: 6 })
    .toFile(out)

  /* metadata().size is only set for buffer inputs, so stat the files. */
  const inSize = statSync(src).size
  const outSize = statSync(out).size
  before += inSize
  after += outSize
  made.push(out)
  console.log(
    `${slug.padEnd(18)} ${String(w).padStart(4)}x${String(h).padStart(4)} → ${side}²  ` +
    `${String(Math.round(inSize / 1024)).padStart(5)} KB → ${String(Math.round(outSize / 1024)).padStart(4)} KB`,
  )
}

console.log(
  `\n${made.length} cutouts · ${(before / 1048576).toFixed(1)} MB → ${(after / 1048576).toFixed(2)} MB ` +
  `(${(100 - (after / before) * 100).toFixed(0)}% smaller)`,
)

if (PREVIEW) {
  const CELL = 300
  const cols = 3
  const rows = Math.ceil(made.length / cols)
  const tiles = await Promise.all(
    made.map(async (f, i) => ({
      input: await sharp(f)
        .resize(CELL - 24, CELL - 24, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png().toBuffer(),
      left: (i % cols) * CELL + 12,
      top: Math.floor(i / cols) * CELL + 12,
    })),
  )
  const sheet = await sharp({
    create: { width: cols * CELL, height: rows * CELL, channels: 3, background: { r: 20, g: 16, b: 18 } },
  }).composite(tiles).png().toBuffer()
  writeFileSync(process.env.PREVIEW_OUT || 'cutout-sheet.png', sheet)
  console.log('contact sheet → ' + (process.env.PREVIEW_OUT || 'cutout-sheet.png'))
}
