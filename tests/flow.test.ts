import { expect, test } from 'claude-code/testing'

import { restyle, withLast } from '../hooks/frame'

const BACKDROP = {
  plugin: 'tokyo-sakura',
  surface: 'desktop',
  component: 'Backdrop',
  props: { scene: 'tokyo-sakura', plugin: 'tokyo-sakura', glass: false },
} as const

test('a session dresses, reacts to a turn and shows the band', async ($, on) => {
  const logs: string[] = []
  const looks: unknown[] = []
  const ran: string[] = []
  on('clock.now', () => ({ value: 0 }))
  on('clock.every', () => ({ value: undefined }))
  const timers: (() => void)[] = []
  // A timer runs its work when this answers, so the test says when.
  on('clock.after', () => new Promise(resolve => timers.push(() => resolve({ value: undefined }))))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('ui.log', (_, e) => {
    logs.push(JSON.stringify(e))
    return { value: undefined }
  })
  on('theme.set', (_, e) => {
    looks.push(e)
    return { value: { isDrawn: true, requestId: 'theme' } }
  })
  on('command.register', () => ({ value: { command: 'sakura' } }))
  on('command.run', { command: 'compact' }, (_, e) => {
    ran.push(e.command)
    return { text: '' }
  })
  on('session.usage', () => ({
    value: {
      startedAt: 0,
      context: { window: 100, tokens: 42, percent: 42 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 18 }],
    },
  }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  // The first look, sound and message styles included, was taken as it is.
  expect(logs).toEqual([])
  expect(looks.length).toBe(1)

  const scene = await $.ui.mount(BACKDROP)
  const values = async () => (await scene.find({ type: 'Shader' }))?.props.values
  expect(await values()).toEqual({ amount: 0.75, gust: 0, flurry: 0 })
  await $.turn.start({ text: 'hi', turnId: 't1' })
  await scene.redraw?.()
  expect(await values()).toEqual({ amount: 0.75, gust: 1, flurry: 0 })
  // One sweep, then nothing while the turn goes on.
  timers.shift()?.()
  for (let i = 0; i < 20; i++) await Promise.resolve()
  await scene.redraw?.()
  expect(await values()).toEqual({ amount: 0.75, gust: 0, flurry: 0 })
  await $.turn.complete({ answer: 'done', durationMs: 5000, isAborted: false, turnId: 't1', reason: 'answer' })
  await scene.redraw?.()
  expect(await values()).toEqual({ amount: 0.75, gust: 0, flurry: 1 })
  await scene.unmount()

  const props = { hasSurvey: false, isWorking: false, view: {}, bodyColumns: 100, scroll: { offset: 0, bodyRows: 5 } }
  for (const surface of ['desktop', 'terminal'] as const) {
    const band = await $.ui.mount({ plugin: 'tokyo-sakura', surface, component: 'AbovePrompt', props } as never)
    expect(await band.find({ key: 'compact' })).toBeDefined()
    expect(await band.find(surface === 'desktop' ? { type: 'Svg' } : { type: 'Text', text: /42% context/ })).toBeDefined()
    // A blossom for each of the two meters, and a branch on each corner of the chat box
    expect(await band.findAll({ type: 'Svg' })).toHaveLength(surface === 'desktop' ? 4 : 0)
    await band.unmount()
  }
})

test("Ponytail's row is evenly spaced, with Minimize last", () => {
  const button = (key: string) => ({ type: 'Button', props: { key, label: key }, press: { plugin: 'ponytail', handle: 7 } }) as never
  const row = { type: 'Box', props: { flexDirection: 'row', gap: 2 }, children: [{ type: 'Text', children: ['●'] }, { type: 'Box', props: { flexGrow: 1 } }, button('review')] } as never
  const open = { type: 'Box', props: { flexDirection: 'column' }, children: [row, { type: 'Svg', props: { source: '<svg><style>.v{}</style></svg>', alt: 'cost' } }] } as never

  for (const tree of [row, open]) {
    const drawn = JSON.stringify(withLast(restyle(tree), button('fold')))
    expect(drawn).toContain('"justifyContent":"space-between"')
    expect(drawn).toContain('❀')
    expect(drawn).not.toContain('flexGrow')
    // The button Ponytail drew keeps its handle, and Minimize is added once.
    expect(drawn).toContain('"key":"review","label":"review"},"press":{"plugin":"ponytail","handle":7}')
    expect(drawn.split('"key":"fold"')).toHaveLength(2)
  }
})
