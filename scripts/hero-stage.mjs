/* Builds the hero's studio plate from a generated cyclorama sweep.

   The generated sweep has the lighting we want — one overhead pool, a clean
   floor line, soft falloff into the corners — but it renders brown rather
   than the brand orange. Rather than accept an off-brand background, the
   image is used only for its *light*: luminance is extracted and remapped
   onto a three-stop ramp built from the brand palette, so the falloff and
   grain survive while the hue is exactly ours.

   Run: node scripts/hero-stage.mjs <source.png>
   Writes src/assets/new-images/hero-stage.webp
*/
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const SRC = process.argv[2]
const OUT = 'src/assets/new-images/hero-stage.webp'
const WIDTH = Number(process.env.WIDTH ?? 2000)

if (!SRC) {
  console.error('usage: node scripts/hero-stage.mjs <source.png>')
  process.exit(1)
}

/* Shadow → mid → highlight, all derived from --c-accent #E8550D. */
const RAMP = [
  { at: 0.0, rgb: [58, 16, 2] },
  { at: 0.42, rgb: [168, 53, 4] },
  { at: 0.72, rgb: [232, 85, 13] },
  { at: 1.0, rgb: [255, 170, 112] },
]

const lerp = (a, b, t) => a + (b - a) * t
const sample = (t) => {
  for (let i = 1; i < RAMP.length; i++) {
    if (t <= RAMP[i].at) {
      const lo = RAMP[i - 1]
      const hi = RAMP[i]
      const k = (t - lo.at) / (hi.at - lo.at)
      return [0, 1, 2].map((c) => Math.round(lerp(lo.rgb[c], hi.rgb[c], k)))
    }
  }
  return RAMP[RAMP.length - 1].rgb
}

/* Precompute the 256-entry lookup rather than interpolating per pixel. */
const LUT = Array.from({ length: 256 }, (_, i) => sample(i / 255))

const { data, info } = await sharp(SRC)
  .resize(WIDTH, null, { fit: 'inside' })
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })

const { width: W, height: H } = info
const out = Buffer.alloc(W * H * 3)

/* Rec.709 luma, then stretched so the plate uses the full ramp — the source
   sits in a narrow band and would otherwise map to mud. */
let min = 255
let max = 0
const luma = new Uint8Array(W * H)
for (let i = 0; i < W * H; i++) {
  const y = Math.round(
    0.2126 * data[i * 3] + 0.7152 * data[i * 3 + 1] + 0.0722 * data[i * 3 + 2],
  )
  luma[i] = y
  if (y < min) min = y
  if (y > max) max = y
}
const span = Math.max(1, max - min)

for (let i = 0; i < W * H; i++) {
  const t = Math.min(255, Math.max(0, Math.round(((luma[i] - min) / span) * 255)))
  const [r, g, b] = LUT[t]
  out[i * 3] = r
  out[i * 3 + 1] = g
  out[i * 3 + 2] = b
}

mkdirSync('src/assets/new-images', { recursive: true })
await sharp(out, { raw: { width: W, height: H, channels: 3 } })
  .webp({ quality: 86, effort: 6 })
  .toFile(OUT)

const { size } = await sharp(OUT).metadata()
console.log(`${OUT}  ${W}x${H}  luma ${min}-${max} stretched to 0-255`)
console.log(`${((size || 0) / 1024).toFixed(0)} KB`)
