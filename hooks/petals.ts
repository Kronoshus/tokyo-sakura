import {
  abs, buffer, clamp, cos, dt, exp, first, floor, fract, frame, length, max, min, mix, mod, PI, picture,
  pointers, pow, shader, shapes, sin, size, smoothstep, time, values, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Which petals do what, by number.
const TRAIL = 40 // 0 to 39: shed by the moving pointer
const PUFF = 54 // 40 to 53: thrown out by a click
const GUST = 204 // 54 to 203: sweep once from top left to bottom right when Claude starts
const COUNT = 242 // 204 to 241: fall when Claude finishes

// Seconds a petal of the gust takes from corner to corner. The mod lets petals in for 1.2 more,
// so the whole sweep is over in 3. More petals or a shorter sweep can trip the app's flash guard.
const CROSSING = 1.75

// amount is how lush it is, 0 for none; gust and flurry are 1 while each lets petals in.
const mood = values({ amount: [0, 1], gust: [0, 1], flurry: [0, 1] })

const chance = (seed: number): number => fract(sin(seed * 12.9898) * 43758.5453)

// Row 0: place and speed, in points. Row 1: seconds left, seconds given, angle, spin.
const petals: Buffer = buffer({ size: [COUNT, 2], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const a = petals.at(vec2(i, 0))
  const b = petals.at(vec2(i, 1))
  let place = vec2(a.xy)
  let speed = vec2(a.zw)
  let left = b.x
  let given = b.y
  let angle = b.z
  let spin = b.w
  const step = min(dt, 0.05)
  const seed = i + mod(frame, 977) * 0.37
  const isGust = i >= PUFF && i < GUST
  let allowed = chance(i + 0.3) < mood.amount
  // From the top left corner to the bottom right, and the way across it.
  const span = length(size)
  const front = (2 * size.x * size.y) / span
  if (isGust) {
    // A narrower window gets fewer, so no spot is crossed often enough to count as flashing.
    allowed = chance(i + 0.3) < (mood.amount * 0.25 + 0.22) * min(front / 1568, 1.6)
  }
  const ahead = vec2(size.x / span, -size.y / span)
  const across = vec2(size.y / span, size.x / span)
  let born = false

  if (left > 0) {
    if (isGust) {
      // Neighbors turn nearly together, so the sheet of petals whirls as one.
      const turning = (given - left) * 4.5 + chance(i) * 1.6
      speed = vec2(ahead * (span / CROSSING) + vec2(cos(turning), sin(turning)) * 230)
    } else {
      const drift = vec2(sin(time * 1.7 + i * 2.4) * 34, -48)
      speed = vec2(mix(drift, speed, exp(-step * 1.8)))
    }
    place = vec2(place + speed * step)
    angle = angle + spin * step
    left = left - step
    if (place.x > size.x + 30 || place.y < -30) {
      left = 0
    }
  }

  if (allowed) {
    if (i < TRAIL) {
      // One a frame may start, so a fast sweep sheds a trail and not a cloud.
      if (left <= 0 && mod(frame, TRAIL) === i) {
        for (const q of pointers) {
          const move = vec2(q.at - q.was)
          const pace = length(move) / max(step, 0.004)
          if (q.gone === 0 && q.age > 0 && pace > 50) {
            const push = min(pace * 0.14, 130) / max(length(move), 0.001)
            place = vec2(mix(q.was, q.at, chance(seed)) + vec2(chance(seed + 1) - 0.5, chance(seed + 2) - 0.5) * 22)
            speed = vec2(move * push + vec2(chance(seed + 3) - 0.5, chance(seed + 4) - 0.2) * 60)
            given = 1.8 + chance(seed + 5) * 1.5
            born = true
          }
        }
      }
    } else if (i < PUFF) {
      for (const q of pointers) {
        if (q.down > 0.5 && q.age === 0 && q.over < 0.5) {
          const way = ((i - TRAIL) / (PUFF - TRAIL)) * 2 * PI + chance(seed)
          place = vec2(q.at + vec2(cos(way), sin(way)) * 8)
          speed = vec2(vec2(cos(way), sin(way)) * (90 + chance(seed + 1) * 110))
          given = 1.6 + chance(seed + 2) * 1.2
          born = true
        }
      }
    } else if (isGust) {
      if (left <= 0 && mood.gust > 0.5 && chance(seed) < step * 2.4) {
        // A front as wide as the window, just outside its top left corner.
        const wide = (chance(seed + 1) - 0.5) * front
        place = vec2(vec2(0, size.y) + across * wide - ahead * 25)
        speed = vec2(0)
        given = 3
        born = true
      }
    } else if (left <= 0 && mood.flurry > 0.5 && chance(seed) < 0.02) {
      place = vec2(size.x * chance(seed + 1), size.y + 15)
      speed = vec2(0, -90)
      given = 6 + chance(seed + 2) * 5
      born = true
    }
  }

  if (born) {
    left = given
    angle = chance(seed + 6) * 2 * PI
    spin = (chance(seed + 7) - 0.5) * 5
    if (isGust) {
      spin = spin * 3
    }
  }
  if (first) {
    left = 0
  }
  if (p.cell.y < 0.5) {
    return vec4(place, speed)
  }
  return vec4(left, given, angle, spin)
})

// One soft ring for each click on the open background, gone within a second.
const ring = picture(p => {
  let glow = 0
  if (mood.amount > 0) {
    for (const q of pointers) {
      if (q.down > 0.5 && q.over < 0.5 && q.age < 0.8) {
        const far = abs(length(p.point - q.at) - (10 + q.age * 120))
        const fade = 1 - q.age / 0.8
        glow = glow + smoothstep(9, 0, far) * fade * fade * 0.5
      }
    }
  }
  const alpha = min(glow, 0.5)
  return vec4(vec3(vec3(0.957, 0.655, 0.769) * alpha), alpha)
})

const falling = shapes(
  { count: 4, instances: COUNT, cover: 0.1, draw: 'strip' },
  (vertex, instance) => {
    const a = petals.at(vec2(instance, 0))
    const b = petals.at(vec2(instance, 1))
    if (b.x <= 0) {
      return { hide: true }
    }
    const corner = vec2(mod(vertex, 2) * 2 - 1, floor(vertex / 2) * 2 - 1)
    let radius = 7 + chance(instance + 0.5) * 5
    if (instance >= PUFF && instance < GUST) {
      radius = radius * 1.6
    }
    // Narrowing one side reads as the petal tumbling.
    const flat = vec2(corner.x, corner.y * (0.4 + 0.6 * abs(cos(b.z * 1.3 + instance))))
    const turned = vec2(flat.x * cos(b.z) - flat.y * sin(b.z), flat.x * sin(b.z) + flat.y * cos(b.z))
    const spot = vec2(a.xy + turned * radius)
    const fade = min(b.x / 0.8, 1) * min((b.y - b.x) / 0.2, 1)
    return { at: vec2((spot / size) * 2 - 1), a: vec4(corner, fade, chance(instance + 9)) }
  },
  spot => {
    const u = spot.a.x
    const v = abs(spot.a.y)
    const along = clamp(u * 0.5 + 0.5, 0, 1)
    const side = 0.75 * pow(max(sin(PI * pow(along, 1.4)), 0.0001), 0.7) - v
    const tip = 0.72 - 0.26 * max(1 - v / 0.2, 0) - u
    const alpha = smoothstep(0, 0.14, min(side, tip)) * spot.a.z * 0.9
    const pink = mix(vec3(0.957, 0.655, 0.769), vec3(1, 0.83, 0.89), spot.a.w)
    const color = mix(vec3(0.85, 0.42, 0.58), pink, smoothstep(0, 0.45, along))
    return vec4(vec3(color * alpha), alpha)
  },
)

export default shader({ fps: 60, passes: [petals, ring, falling] })
