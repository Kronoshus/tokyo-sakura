// Draws hooks/scene.ts. Run: node scripts/scene.mjs
import { writeFileSync } from 'node:fs'

const W = 1600, H = 900, HORIZON = 800
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const between = (a, b) => a + rnd() * (b - a)
const pick = list => list[Math.floor(rnd() * list.length)]
const n = v => String(Math.round(v * 10) / 10)
const rect = (x, y, w, h) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`

// Stars
let stars = '', bright = ''
for (let i = 0; i < 90; i++) {
  const s = between(0.8, 2)
  const star = rect(rnd() * W, rnd() * 480, s, s)
  if (i % 6) stars += star
  else bright += star
}

// Skyline: far, middle and near, as in the wallpaper
const NEON = ['#7aa2f7', '#7dcfff', '#bb9af7', '#ff9ec7', '#73daca', '#f4a7c4']
const LAYERS = [
  { w: [34, 74], h: [0.2, 0.46], body: '#1e2133', lit: 0.1, size: 3, gap: 8 },
  { w: [50, 105], h: [0.14, 0.34], body: '#171a2b', lit: 0.16, size: 4, gap: 10 },
  { w: [80, 160], h: [0.05, 0.2], body: '#0f111c', lit: 0.2, size: 5, gap: 12 },
]
let city = ''
for (const [depth, layer] of LAYERS.entries()) {
  let bodies = '', gold = '', cyan = '', signs = ''
  for (let x = 0; x < W; ) {
    const w = between(...layer.w), h = H * between(...layer.h), top = HORIZON - h
    bodies += rect(x, top, w + 1, H - top)
    if (rnd() < 0.4) bodies += rect(x + w * 0.3, top - between(10, 26), 3, 30)
    for (let y = top + 10; y < HORIZON + depth * 25; y += layer.size + layer.gap) {
      for (let wx = x + 7; wx < x + w - 7; wx += layer.size + layer.gap) {
        if (rnd() > layer.lit) continue
        if (rnd() < 0.75) gold += rect(wx, y, layer.size, layer.size + 1)
        else cyan += rect(wx, y, layer.size, layer.size + 1)
      }
    }
    if (depth > 0 && w > 56 && rnd() < 0.5) {
      const sw = 10 + depth * 4, sh = Math.max(36, h * between(0.25, 0.42))
      const sx = rnd() < 0.5 ? x + 5 : x + w - sw - 5, sy = top + 16, color = pick(NEON)
      let bars = ''
      for (let y = sy + 5; y + 7 < sy + sh; y += 14) bars += rect(sx + 3, y, sw - 6, 7)
      signs += `<g class="neon" style="animation-delay:-${n(rnd() * 9)}s"><ellipse cx="${n(sx + sw / 2)}" cy="${n(sy + sh / 2)}" rx="${n(sw * 3.4)}" ry="${n(sh * 1.1)}" fill="url(#glow${NEON.indexOf(color)})"/><path d="${rect(sx, sy, sw, sh)}" fill="${color}" fill-opacity=".18" stroke="${color}" stroke-width="1.5"/><path d="${bars}" fill="${color}" opacity=".85"/></g>`
    }
    x += w
  }
  city += `<path d="${bodies}" fill="${layer.body}"/><path d="${gold}" fill="#e0af68" opacity=".5"/><path d="${cyan}" fill="#7dcfff" opacity=".45"/>${signs}`
}

// Rain: one sheet, drawn twice, so it loops without a seam
let drops = ''
for (let i = 0; i < 90; i++) {
  const l = between(12, 28)
  drops += `M${n(rnd() * W)} ${n(rnd() * H)}l${n(-l * 0.12)} ${n(l)}`
}

// A cherry branch reaching in from the top right, across the moon
const wood = { 9: '', 5: '', 3: '', 1.6: '' }
const petalsBack = [], petalsFront = []
let hearts = ''
const petal = (x, y, r, a) => {
  const at = (d, turn) => `${n(Math.cos(a + turn) * d * r)} ${n(Math.sin(a + turn) * d * r)}`
  const back = (d, turn) => `${n(Math.cos(a + turn) * d * r - Math.cos(a) * 0.86 * r)} ${n(Math.sin(a + turn) * d * r - Math.sin(a) * 0.86 * r)}`
  return `M${n(x)} ${n(y)}c${at(0.55, -0.85)} ${at(1.05, -0.5)} ${at(1, -0.14)}L${n(x + Math.cos(a) * 0.86 * r)} ${n(y + Math.sin(a) * 0.86 * r)}l${back(1, 0.14)}C${[[1.05, 0.5], [0.55, 0.85]].map(([d, t]) => `${n(x + Math.cos(a + t) * d * r)} ${n(y + Math.sin(a + t) * d * r)}`).join(' ')} ${n(x)} ${n(y)}z`
}
const flower = (x, y, r) => {
  const turn = rnd() * 6.28
  let d = ''
  for (let k = 0; k < 5; k++) d += petal(x, y, r, turn + (k * 6.283) / 5)
  ;(rnd() < 0.45 ? petalsBack : petalsFront).push(d)
  hearts += `M${n(x - r * 0.16)} ${n(y)}a${n(r * 0.16)} ${n(r * 0.16)} 0 1 0 ${n(r * 0.32)} 0a${n(r * 0.16)} ${n(r * 0.16)} 0 1 0 ${n(-r * 0.32)} 0`
}
const WIDTHS = [9, 5, 3, 1.6]
const grow = (x, y, angle, length, level) => {
  const steps = 5
  let d = `M${n(x)} ${n(y)}`
  for (let i = 0; i < steps; i++) {
    angle += between(-0.2, 0.2)
    x += (Math.cos(angle) * length) / steps
    y += (Math.sin(angle) * length) / steps
    d += `L${n(x)} ${n(y)}`
    if (level < 2 && i > 0) grow(x, y, angle + (i % 2 ? -1 : 1) * between(0.45, 0.85), length * between(0.34, 0.5), level + 1)
    if (level > 0 && rnd() < 0.3 + level * 0.1) flower(x + between(-7, 7), y + between(-7, 7), between(8, 14))
  }
  wood[WIDTHS[level]] += d
  flower(x, y, between(10, 15))
}
grow(1620, 30, 2.85, 470, 0)
grow(1620, 170, 2.6, 230, 1)
const branch =
  Object.entries(wood).map(([w, d]) => `<path d="${d}" stroke-width="${w}"/>`).join('')

// Falling petals, each with a resting place for reduced motion
const falling = ['', '']
for (let i = 0; i < 24; i++) {
  const x = between(60, W + 120), y = between(40, H - 60), r = between(7, 13), time = between(26, 46)
  falling[i % 3 ? 1 : 0] += `<g transform="translate(${n(x)} ${n(y)})"><g class="fall" style="animation-duration:${n(time)}s;animation-delay:-${n(rnd() * time)}s"><path class="sway" style="animation-duration:${n(between(6, 11))}s" d="${petal(0, 0, r, rnd() * 6.28)}" fill="${pick(['#f4a7c4', '#ffc9dd', '#ff9ec7'])}" opacity="${n(between(0.5, 0.9))}"/></g></g>`
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMid slice"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/><stop offset=".3" stop-color="{high}"/><stop offset=".47" stop-color="{low}"/><stop offset=".68" stop-color="{horizon}"/></linearGradient><radialGradient id="halo"><stop offset="0" stop-color="#d4b3f0" stop-opacity=".34"/><stop offset=".35" stop-color="#bb9af7" stop-opacity=".13"/><stop offset="1" stop-color="#bb9af7" stop-opacity="0"/></radialGradient>${NEON.map((c, i) => `<radialGradient id="glow${i}"><stop offset="0" stop-color="${c}" stop-opacity=".3"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs><style>.neon{animation:glow 9s ease-in-out infinite}.fall{animation:fall 34s linear infinite}.sway{animation:sway 8s ease-in-out infinite alternate}.rain{animation:rain 5s linear infinite}@keyframes glow{50%{opacity:.62}}@keyframes fall{from{transform:translate(160px,-900px)}to{transform:translate(-160px,900px)}}@keyframes sway{from{transform:translateX(-22px) rotate(-50deg)}to{transform:translateX(22px) rotate(70deg)}}@keyframes rain{from{transform:translateY(-${H}px)}to{transform:translateY(0)}}</style><rect width="${W}" height="${H}" fill="url(#sky)"/><g opacity="{stars}"><path d="${stars}" fill="#c0caf5" opacity=".45"/><path d="${bright}" fill="#e6d9e4" opacity=".85"/></g><g opacity="{moon}"><circle cx="1248" cy="160" r="210" fill="url(#halo)"/><circle cx="1248" cy="160" r="42" fill="#eadcf0"/><circle cx="1236" cy="150" r="9" fill="#d3c0dc" opacity=".5"/><circle cx="1262" cy="172" r="6" fill="#d3c0dc" opacity=".5"/></g>${city}<g class="rain" display="{rain}" fill="none" stroke="#9fb4ea" stroke-width="1" opacity=".16"><path d="${drops}"/><path d="${drops}" transform="translate(0 ${H})"/></g><g fill="none" stroke="#5a3d4c" stroke-linecap="round" stroke-linejoin="round">${branch}</g><path d="${petalsBack.join('')}" fill="#d987a9"/><path d="${petalsFront.join('')}" fill="#f7bdd2"/><path d="${hearts}" fill="#b8456f"/><g display="{few}">${falling[0]}</g><g display="{many}">${falling[1]}</g></svg>`

writeFileSync(new URL('../hooks/scene.ts', import.meta.url), `// Written by scripts/scene.mjs: change that and run it again.\n// sky.ts fills in the names in braces.\nexport const SCENE =\n  '${svg}'\n`)
if (process.argv[2]) writeFileSync(process.argv[2], svg) // still holds the names in braces
console.log(svg.length, 'characters:', city.length, 'city,', petalsBack.join('').length + petalsFront.join('').length, 'blossom')
