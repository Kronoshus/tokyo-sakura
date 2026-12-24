import { SCENE } from './scene'

export type Phase = 'night' | 'dawn' | 'day' | 'dusk'
export type Prefs = {
  mood: 'calm' | 'normal' | 'lush'
  sky: 'auto' | Phase
  rain: boolean
  petals: boolean
  react: boolean
  band: boolean
  chat: boolean
  /** Whether Ponytail's band is folded to its small button. */
  isFolded: boolean
}

type Sky = { colors: readonly [top: string, high: string, low: string, horizon: string]; stars: number; moon: number }

const SKIES: Record<Phase, Sky> = {
  night: { colors: ['#0f0f17', '#1a1b26', '#2f2746', '#6b3f62'], stars: 1, moon: 1 },
  dawn: { colors: ['#16182a', '#2f3557', '#6b4a6e', '#b57f93'], stars: 0.5, moon: 0.8 },
  day: { colors: ['#1f2335', '#3b4261', '#565f89', '#8a86ad'], stars: 0.15, moon: 0.55 },
  dusk: { colors: ['#1a1b30', '#3d2c5a', '#84466f', '#c86f86'], stars: 0.4, moon: 0.9 },
}

// The Tokyo Night City wallpaper's hours. Each sky fades in over its first 90 minutes.
const HOURS: readonly (readonly [from: number, phase: Phase])[] = [
  [0, 'night'],
  [5, 'dawn'],
  [7, 'day'],
  [17, 'dusk'],
  [20, 'night'],
]
const FADE = 90

const mix = (a: string, b: string, f: number): string =>
  '#' +
  [1, 3, 5]
    .map(i => {
      const from = parseInt(a.slice(i, i + 2), 16)
      return Math.round(from + (parseInt(b.slice(i, i + 2), 16) - from) * f).toString(16).padStart(2, '0')
    })
    .join('')

export const skyAt = (minutes: number): Sky => {
  let now = 0
  HOURS.forEach(([from], i) => {
    if (from * 60 <= minutes) now = i
  })
  const [from, phase] = HOURS[now]!
  const to = SKIES[phase]
  const was = SKIES[HOURS[Math.max(0, now - 1)]![1]]
  const f = Math.min(1, (minutes - from * 60) / FADE)
  const at = (i: 0 | 1 | 2 | 3) => mix(was.colors[i], to.colors[i], f)

  return {
    colors: [at(0), at(1), at(2), at(3)],
    stars: was.stars + (to.stars - was.stars) * f,
    moon: was.moon + (to.moon - was.moon) * f,
  }
}

export const sceneFor = (prefs: Prefs, minutes: number): string => {
  // Ten-minute steps: each new drawing starts its petals over, so change it seldom.
  const sky = prefs.sky === 'auto' ? skyAt(Math.floor(minutes / 10) * 10) : SKIES[prefs.sky]
  const shown = (on: boolean) => (on ? 'inline' : 'none')
  const fill: Record<string, string> = {
    top: sky.colors[0],
    high: sky.colors[1],
    low: sky.colors[2],
    horizon: sky.colors[3],
    stars: sky.stars.toFixed(2),
    moon: sky.moon.toFixed(2),
    rain: shown(prefs.rain),
    few: shown(prefs.petals),
    many: shown(prefs.petals && prefs.mood !== 'calm'),
  }

  return SCENE.replace(/\{([a-z]+)\}/g, (whole, name: string) => fill[name] ?? whole)
}
