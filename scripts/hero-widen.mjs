/* Builds a wide version of the hero photo by extending its own wall.

   hero-modern.webp is 1700x1272 (1.34:1) but the desktop hero card is a wide
   band (~2.4:1). With object-fit: cover that means a hard vertical crop, and
   the only way to recover the framing is a taller card. Widening the picture
   instead keeps the card short: the subject occupies less of a wider frame,
   so she reads smaller and nothing is cut.

   The left third of the shot is plain orange wall with a gentle horizontal
   gradient and a soft vertical falloff. A strip from that side scales out to
   any width without a visible seam — the vertical falloff is preserved
   exactly, and the horizontal gradient is so shallow that stretching it reads
   as more wall rather than a smear.

   Mobile keeps the original file, whose 1.34:1 matches the stacked layout.

   Run: node scripts/hero-widen.mjs [targetAspect]
   Writes src/assets/new-images/hero-modern-wide.webp
*/
import sharp from 'sharp'
import { statSync } from 'node:fs'

const SRC = 'src/assets/new-images/hero-modern.webp'
const OUT = 'src/assets/new-images/hero-modern-wide.webp'
const TARGET = Number(process.argv[2] || 2.45)
/* Sampled well inside the flat wall, clear of her shoulder and of the
   shadow she casts on the right. */
const STRIP = 260
/* The join is blended over this many pixels so no hard edge survives. */
const FEATHER = 180

const { width: W, height: H } = await sharp(SRC).metadata()
const targetW = Math.round(H * TARGET)
const pad = targetW - W

if (pad <= 0) {
  console.error(`source is already ${(W / H).toFixed(2)}:1 — nothing to extend`)
  process.exit(1)
}

const src = await sharp(SRC).toBuffer()

/* The extension: the strip stretched across the new area. */
const extension = await sharp(SRC)
  .extract({ left: 0, top: 0, width: STRIP, height: H })
  .resize(pad + FEATHER, H, { fit: 'fill' })
  .toBuffer()

/* Feather the seam: the original is composited over the extension through a
   left-to-right alpha ramp, so the two blend instead of butting together. */
const ramp = Buffer.alloc(FEATHER * H)
for (let x = 0; x < FEATHER; x++) {
  const t = x / (FEATHER - 1)
  const eased = t * t * (3 - 2 * t)
  for (let y = 0; y < H; y++) ramp[y * FEATHER + x] = Math.round(eased * 255)
}

const srcHead = await sharp(src)
  .extract({ left: 0, top: 0, width: FEATHER, height: H })
  .ensureAlpha()
  .joinChannel(await sharp(ramp, { raw: { width: FEATHER, height: H, channels: 1 } }).toBuffer(), {
    raw: { width: FEATHER, height: H, channels: 1 },
  })
  .png()
  .toBuffer()

const srcRest = await sharp(src)
  .extract({ left: FEATHER, top: 0, width: W - FEATHER, height: H })
  .toBuffer()

await sharp({ create: { width: targetW, height: H, channels: 3, background: { r: 0, g: 0, b: 0 } } })
  .composite([
    { input: extension, left: 0, top: 0 },
    { input: srcHead, left: pad, top: 0 },
    { input: srcRest, left: pad + FEATHER, top: 0 },
  ])
  .webp({ quality: 88, effort: 6 })
  .toFile(OUT)

console.log(`${W}x${H} (${(W / H).toFixed(2)}:1)  ->  ${targetW}x${H} (${(targetW / H).toFixed(2)}:1)`)
console.log(`extended ${pad}px of wall from a ${STRIP}px strip, ${FEATHER}px feathered join`)
console.log(`${Math.round(statSync(SRC).size / 1024)} KB -> ${Math.round(statSync(OUT).size / 1024)} KB`)
console.log(`original frame now occupies ${Math.round((W / targetW) * 100)}% of the width`)
