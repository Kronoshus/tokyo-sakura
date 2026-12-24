import { expect, test } from 'claude-code/testing'

import { metersOf, textOf } from '../hooks/band'
import { change, problems } from '../hooks/register'
import { sceneFor, skyAt } from '../hooks/sky'
import type { Prefs } from '../hooks/sky'

const PREFS: Prefs = { mood: 'normal', sky: 'auto', rain: true, petals: true, react: true, band: true, chat: true, isFolded: false }

test('Desktop will paint the colors', async () => {
  expect(problems.filter(line => line.startsWith("Desktop won't paint"))).toEqual([])
})

test('the scene draws, filled in and under the size Desktop keeps', async ($, on) => {
  on('clock.now', () => ({ value: 0 }))
  const ui = await $.ui.mount({ plugin: 'tokyo-sakura', surface: 'desktop', component: 'Backdrop', props: { scene: 'tokyo-sakura', plugin: 'tokyo-sakura', glass: false } })
  expect(await ui.find({ type: 'Svg' })).toBeDefined()
  await ui.unmount()

  for (const sky of ['auto', 'night', 'dawn', 'day', 'dusk'] as const) {
    const scene = sceneFor({ ...PREFS, sky }, 720)
    expect(/"\{[a-z]+\}"/.test(scene)).toBe(false)
    expect(scene.length < 110_000).toBe(true)
  }
})

test('each sky fades in from the one before', async () => {
  expect(skyAt(3 * 60).colors[0]).toBe('#0f0f17')
  expect(skyAt(5 * 60).colors[0]).toBe('#0f0f17')
  expect(skyAt(6 * 60 + 30).colors[0]).toBe('#16182a')
  expect(skyAt(12 * 60).colors[0]).toBe('#1f2335')
  expect(skyAt(19 * 60).colors[0]).toBe('#1a1b30')
  expect(skyAt(23 * 60).colors[0]).toBe('#0f0f17')
})

test('/sakura changes one setting and refuses the rest', async () => {
  expect(change(PREFS, 'calm')).toEqual({ ...PREFS, mood: 'calm' })
  expect(change(PREFS, ' Rain OFF ')).toEqual({ ...PREFS, rain: false })
  expect(change(PREFS, 'sky dusk')).toEqual({ ...PREFS, sky: 'dusk' })
  expect(change({ ...PREFS, petals: false }, 'reset')).toEqual(PREFS)
  for (const wrong of ['sky', 'sky noon', 'rain', 'rain maybe', 'calm now', 'nope']) {
    expect(change(PREFS, wrong)).toBeUndefined()
  }
})

test('the band reads the usage and keeps the tightest context figure', async () => {
  const usage = {
    startedAt: 0,
    context: { window: 200_000, tokens: 80_000, percent: 40, breakdown: { rawMaxTokens: 100_000 } },
    rateLimits: [{ kind: 'five_hour', percentUsed: 12.4, resetsAt: new Date(65 * 60_000).toISOString() }],
  } as unknown as Parameters<typeof metersOf>[0]

  expect(textOf(metersOf(usage, 0))).toBe('context 80%; 5-hour 12%, resets in 1h 5m')
})
