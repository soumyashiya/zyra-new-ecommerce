/* Builds hero-orange.webp from the AI-generated campaign shot (new models
   holding ALLUVI pens on the brand-orange sweep). Widens the plain backdrop
   on the left so the desktop card never crops a face or pen.
   The ratio also sets where the people sit: the photo is flush with the right
   edge, so a narrower target leaves less fabricated backdrop and moves them
   further into the frame. 3.4 fills the card exactly; below that the card
   crops a little off the top and bottom instead.
   Run: node scripts/hero-orange.mjs <source> <out.webp> [ratio] */
import sharp from 'sharp'

const SRC = process.argv[2], OUT = process.argv[3]
const RATIO = Number(process.argv[4]) || 3.4
const { width: W, height: H } = await sharp(SRC).metadata()
const base = await sharp(SRC).removeAlpha().png().toBuffer()
const EXT = Math.max(0, Math.round(H * RATIO) - W)

/* Repeat the left edge column, then blur that strip (plus a blend zone into
   the photo) so the extension reads as the same smooth backdrop. */
const extended = await sharp(base).extend({ left: EXT, extendWith: 'copy' }).toBuffer()
const blend = 200
const SW = EXT + blend
const strip = await sharp(extended).extract({ left: 0, top: 0, width: SW, height: H }).blur(60).removeAlpha().toBuffer()
const mask = Buffer.alloc(SW * H)
for (let y = 0; y < H; y++)
  for (let x = 0; x < SW; x++) mask[y * SW + x] = x < EXT ? 255 : Math.round(255 * (1 - (x - EXT) / blend))
const stripA = await sharp(strip).joinChannel(mask, { raw: { width: SW, height: H, channels: 1 } }).png().toBuffer()
const merged = await sharp(extended).composite([{ input: stripA, left: 0, top: 0 }]).png().toBuffer()
await sharp(merged).resize(3200).webp({ quality: 84 }).toFile(OUT)
console.log({ source: [W, H], ratio: RATIO, widenedBy: EXT })
