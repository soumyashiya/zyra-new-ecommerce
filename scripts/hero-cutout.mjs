/* Builds hero-cutout.webp from hero.png for the stacked phone/tablet hero.
   The plain backdrop fades out towards the top so it melts into the card's
   colour, while the people stay fully opaque (a CSS mask would fade the
   hair too). Run: node scripts/hero-cutout.mjs */
import sharp from 'sharp'

const SRC = 'src/assets/new-images/hero.png'
const OUT = 'src/assets/new-images/hero-cutout.webp'
const FADE = 125 // px over which the backdrop fades in
const RUN = 7 // rows of subject needed before a column counts as "person"

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true })
const { width: W, height: H } = info
const px = (x, y, c) => data[(y * W + x) * 3 + c]
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/* Model the backdrop as a smooth surface, refitting without the outliers
   (the people) each round. */
const basis = (x, y) => {
  const u = (x / W) * 2 - 1
  const v = (y / FADE) * 2 - 1
  return [1, u, u * u, u ** 3, u ** 4, v, v * v, u * v, u * u * v]
}
const solve = (A, b) => {
  const n = b.length
  const M = A.map((r, i) => [...r, b[i]])
  for (let i = 0; i < n; i++) {
    let p = i
    for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r
    ;[M[i], M[p]] = [M[p], M[i]]
    for (let r = 0; r < n; r++) {
      if (r === i) continue
      const f = M[r][i] / M[i][i]
      for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c]
    }
  }
  return M.map((r, i) => r[n] / r[i])
}
const samples = []
for (let y = 0; y < FADE; y += 3) for (let x = 0; x < W; x += 4) samples.push([x, y, basis(x, y)])
const evalFit = (k, b) => k.map((kc) => kc.reduce((s, v, i) => s + v * b[i], 0))
const dist = (x, y, m) => Math.hypot(px(x, y, 0) - m[0], px(x, y, 1) - m[1], px(x, y, 2) - m[2])
const skip = (x) => x > 880 && x < 1200
let coef = null
for (const limit of [Infinity, 60, 35, 22, 16, 14]) {
  const use = samples.filter(([x, y, b]) =>
    coef ? dist(x, y, evalFit(coef, b)) < limit : y < 40 && !skip(x))
  coef = [0, 1, 2].map((c) => {
    const n = 9
    const A = Array.from({ length: n }, () => Array(n).fill(0))
    const r = Array(n).fill(0)
    for (const [x, y, b] of use) {
      for (let i = 0; i < n; i++) {
        r[i] += b[i] * px(x, y, c)
        for (let j = 0; j < n; j++) A[i][j] += b[i] * b[j]
      }
    }
    for (let i = 0; i < n; i++) A[i][i] += 1e-3
    return solve(A, r)
  })
}

/* How unlike the backdrop each pixel is, and where each column's person starts. */
const diff = new Float32Array(W * FADE)
for (let y = 0; y < FADE; y++)
  for (let x = 0; x < W; x++) diff[y * W + x] = dist(x, y, evalFit(coef, basis(x, y)))
const start = new Float32Array(W).fill(FADE)
for (let x = 0; x < W; x++) {
  let run = 0
  for (let y = 0; y < FADE; y++) {
    run = diff[y * W + x] > 26 ? run + 1 : 0
    if (run >= RUN) { start[x] = y - RUN + 1; break }
  }
}
/* Median-filter the outline so single stray hairs don't open whole columns. */
const outline = start.map((_, x) => {
  const w = []
  for (let d = -6; d <= 6; d++) w.push(start[Math.min(W - 1, Math.max(0, x + d))])
  return w.sort((a, b) => a - b)[6]
})

const rgba = Buffer.alloc(W * H * 4)
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const i = y * W + x
    let a = 1
    if (y < FADE) {
      const backdrop = smooth(0, FADE, y)
      const strand = smooth(16, 42, diff[i])
      const person = smooth(-3, 5, y - outline[x])
      a = Math.max(backdrop, strand, person)
      a *= smooth(-2, 4, y) // soften the one spot where the crown meets the edge
    }
    rgba[i * 4] = data[i * 3]
    rgba[i * 4 + 1] = data[i * 3 + 1]
    rgba[i * 4 + 2] = data[i * 3 + 2]
    rgba[i * 4 + 3] = Math.round(a * 255)
  }
}
const out = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
  .webp({ quality: 90, alphaQuality: 100 })
  .toFile(OUT)
console.log(OUT, out.size)
