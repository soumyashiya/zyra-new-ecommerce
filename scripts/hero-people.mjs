/* Builds hero-people.webp from hero.png: the three people with the brown
   studio backdrop removed, so the hero card can paint its own brand-orange
   backdrop in CSS at every screen size.
   Run: node scripts/hero-people.mjs [preview.png] */
import sharp from 'sharp'

const SRC = 'src/assets/new-images/hero.png'
const OUT = 'src/assets/new-images/hero-people.webp'
const NEAR = Number(process.env.NEAR ?? 9) // colour distance that is surely backdrop
const FAR = Number(process.env.FAR ?? 26) // ...and surely not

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
  const v = (y / H) * 2 - 1
  return [1, u, v, u * u, u * v, v * v, u ** 3, u * u * v, u * v * v, v ** 3, u ** 4]
}
const N = basis(0, 0).length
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
const evalFit = (k, b) => k.map((kc) => kc.reduce((s, v, i) => s + v * b[i], 0))
const dist = (x, y, m) => Math.hypot(px(x, y, 0) - m[0], px(x, y, 1) - m[1], px(x, y, 2) - m[2])
const samples = []
for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) samples.push([x, y, basis(x, y)])
let coef = null
for (const limit of [Infinity, 50, 30, 20, 14, 11, 9]) {
  const use = samples.filter(([x, y, b]) =>
    coef ? dist(x, y, evalFit(coef, b)) < limit : x < W * 0.22 || (y < 30 && (x < 880 || x > 1200)))
  coef = [0, 1, 2].map((c) => {
    const A = Array.from({ length: N }, () => Array(N).fill(0))
    const r = Array(N).fill(0)
    for (const [x, y, b] of use) {
      for (let i = 0; i < N; i++) {
        r[i] += b[i] * px(x, y, c)
        for (let j = 0; j < N; j++) A[i][j] += b[i] * b[j]
      }
    }
    for (let i = 0; i < N; i++) A[i][i] += 1e-3
    return solve(A, r)
  })
}

const model = new Float32Array(W * H * 3)
const diff = new Float32Array(W * H)
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const m = evalFit(coef, basis(x, y))
    model.set(m, (y * W + x) * 3)
    diff[y * W + x] = dist(x, y, m)
  }
}

/* Backdrop = backdrop-coloured pixels reachable from the frame's edge. Skin
   and cloth of a similar brown stay, because they are walled off by an
   outline of hair, light or shadow. */
// Backdrop that is shut in between two people, so the edge cannot reach it.
const POCKETS = [[872, 300]]
// ...and the outline it may fill: cheek on the left, hair and jumper on the right.
const inPocket = (x, y) => y > 222 && y < 442 && x > 836 && x < (y < 350 ? 892 : 892 - (y - 350) * 0.5)
// The right-hand jacket runs off the frame and is close to the backdrop colour.
const keep = (x, y) => x > 1380 && y > 432
let reach
const flood = () => {
  reach = new Uint8Array(W * H)
  const stack = []
  const seed = (x, y) => {
    const i = y * W + x
    if (!reach[i] && diff[i] < FAR && !keep(x, y)) { reach[i] = 1; stack.push(i) }
  }
  for (let x = 0; x < W; x++) seed(x, 0)
  for (let y = 0; y < H; y++) { seed(0, y); seed(W - 1, y) }
  for (let x = 0; x < W * 0.15; x++) seed(x, H - 1)
  for (const [x, y] of POCKETS) seed(x, y)
  while (stack.length) {
    const i = stack.pop()
    const x = i % W
    const y = (i - x) / W
    if (x > 0) seed(x - 1, y)
    if (x < W - 1) seed(x + 1, y)
    if (y > 0) seed(x, y - 1)
    if (y < H - 1) seed(x, y + 1)
  }
}
// The pockets sit in shadow: start them from their own colour.
for (const [px0, py0] of POCKETS) {
  const c = [0, 1, 2].map((ch) => px(px0, py0, ch))
  const todo = [py0 * W + px0]
  const seen = new Uint8Array(W * H)
  seen[todo[0]] = 1
  while (todo.length) {
    const i = todo.pop()
    const x = i % W
    const y = (i - x) / W
    model.set(c, i * 3)
    diff[i] = dist(x, y, c)
    for (const [xx, yy] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      const j = yy * W + xx
      if (xx < 0 || yy < 0 || xx >= W || yy >= H || seen[j] || !inPocket(xx, yy) || dist(xx, yy, c) > FAR * 1.6) continue
      seen[j] = 1
      todo.push(j)
    }
  }
}
flood()

/* The smooth surface misses soft shadows the people cast on the backdrop.
   Replace it with the local average of the backdrop found so far, then look
   again. */
for (let pass = 0; pass < 2; pass++) {
  const R = 18
  const S = W + 1
  const sum = [0, 1, 2, 3].map(() => new Float64Array(S * (H + 1)))
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x
      const ok = reach[i] && diff[i] < NEAR * 1.6 ? 1 : 0
      const o = (y + 1) * S + x + 1
      for (let c = 0; c < 4; c++) {
        const v = c === 3 ? ok : ok * px(x, y, c)
        sum[c][o] = v + sum[c][o - 1] + sum[c][o - S] - sum[c][o - S - 1]
      }
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const x0 = Math.max(0, x - R)
      const x1 = Math.min(W, x + R + 1)
      const y0 = Math.max(0, y - R)
      const y1 = Math.min(H, y + R + 1)
      const box = (t) => t[y1 * S + x1] - t[y0 * S + x1] - t[y1 * S + x0] + t[y0 * S + x0]
      const n = box(sum[3])
      if (n < 40) continue
      const i = y * W + x
      const m = [box(sum[0]) / n, box(sum[1]) / n, box(sum[2]) / n]
      model.set(m, i * 3)
      diff[i] = dist(x, y, m)
    }
  }
  flood()
}

const alpha = new Float32Array(W * H)
for (let i = 0; i < W * H; i++) alpha[i] = reach[i] ? smooth(NEAR, FAR, diff[i]) : 1

const rgba = Buffer.alloc(W * H * 4)
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const i = y * W + x
    // Soften the matte's edge by one pixel.
    let a = 0
    let n = 0
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx
        const yy = y + dy
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue
        a += alpha[yy * W + xx]
        n++
      }
    }
    a = Math.min(alpha[i] > 0.999 && a / n > 0.85 ? 1 : a / n, 1)
    for (let c = 0; c < 3; c++) {
      // Take the old backdrop's share back out of half-transparent pixels.
      const v = a > 0.04 && a < 1 ? (px(x, y, c) - (1 - a) * model[i * 3 + c]) / a : px(x, y, c)
      rgba[i * 4 + c] = Math.max(0, Math.min(255, Math.round(v)))
    }
    rgba[i * 4 + 3] = Math.round(a * 255)
  }
}

const out = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } })
  .webp({ quality: 88, alphaQuality: 100 })
  .toFile(OUT)
console.log(OUT, out.size)

if (process.argv[2]) {
  const bg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" x2="1"><stop stop-color="#c44204"/><stop offset="1" stop-color="#ee7a3c"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
  )
  await sharp(bg).composite([{ input: OUT }]).png().toFile(process.argv[2])
}
