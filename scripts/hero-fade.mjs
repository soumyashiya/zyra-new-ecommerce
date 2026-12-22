// Makes a copy of the hero whose top edge fades to transparent, for panels
// that lay it over their own orange gradient (sign-in card).
// Usage: node scripts/hero-fade.mjs <in.webp> <out.webp>
import sharp from 'sharp'
const [SRC, OUT] = process.argv.slice(2)
const img = sharp(SRC).resize(1800).removeAlpha()
const { data, info } = await img.raw().toBuffer({ resolveWithObject: true })
const { width: W, height: H } = info
const FADE = Math.round(H * 0.3)
const alpha = Buffer.alloc(W * H)
for (let y = 0; y < H; y++) {
  const t = Math.min(1, y / FADE)
  const a = Math.round(255 * t * t * (3 - 2 * t))
  alpha.fill(a, y * W, (y + 1) * W)
}
await sharp(data, { raw: info })
  .joinChannel(alpha, { raw: { width: W, height: H, channels: 1 } })
  .webp({ quality: 82, alphaQuality: 80 })
  .toFile(OUT)
console.log({ W, H, FADE })
