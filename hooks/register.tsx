import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { blossomSvg, colorOf, metersOf, textOf } from './band'
import type { Meter } from './band'
import { EVEN, FRAME, hasButton, restyle, sprigSvg, withLast } from './frame'
import { makeColors } from './make-colors.js'
import { sceneFor } from './sky'
import type { Phase, Prefs } from './sky'
import { soundFor } from './sound'

// The tokyo-sakura skin's palette on the Tokyo Night City wallpaper's page color.
export const { theme, problems } = makeColors({
  label: 'Tokyo Sakura',
  only: 'dark',
  roles: { accent: '#f4a7c4', danger: '#f7768e', success: '#a6d189', warning: '#e8c08a', pro: '#bb9af7' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#16161e',
        'surface-1': '#1f1b2a',
        'surface-2': '#261e2b',
        'surface-3': '#2e2433',
        'text-primary': '#e6d9e4',
        'text-secondary': '#cbb8c9',
        'text-muted': '#a993a8',
      },
    },
  },
})

const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'tokyo-sakura', glass: { blur: 14, tint: '#1a1826', opacity: 0.74 } },
}

const STYLE: ThemeSetArgs['style'] = {
  UserMessage: {
    color: '#f6e6ef',
    backgroundColor: '#43293c',
    paddingX: 18,
    paddingY: 12,
    paddingRight: 34,
    fill: {
      vector: {
        viewBox: 96,
        slice: 32,
        paths: [
          { d: 'M14 0H82A14 14 0 0 1 96 14V82A14 14 0 0 1 82 96H14A14 14 0 0 1 0 82V14A14 14 0 0 1 14 0Z', color: '#43293c' },
          // One petal, inside the top right corner's slice
          { d: 'M74 22C71 13 77 7 84 7L85 10L88 10C89 17 83 23 74 22Z', color: '#f4a7c4' },
        ],
      },
    },
  },
  AssistantMessage: {
    color: '#e6d9e4',
    backgroundColor: '#1b1825f2',
    borderColor: '#f4a7c433',
    radius: 14,
    paddingX: 18,
    paddingY: 12,
  },
  ToolUse: { color: '#cbb8c9', backgroundColor: '#1b1825eb', radius: 8, paddingX: 10, paddingY: 2 },
}

const DEFAULTS: Prefs = { mood: 'normal', sky: 'auto', rain: true, petals: true, react: true, band: true, chat: true, isFolded: false }
const AMOUNT = { calm: 0.4, normal: 0.75, lush: 1 } as const
const SKY_NAMES: readonly (Phase | 'auto')[] = ['auto', 'night', 'dawn', 'day', 'dusk']
const HELP =
  'Use: /sakura calm | normal | lush, /sakura sky auto | dawn | day | dusk | night, or /sakura rain | petals | react | band | chat on | off, or /sakura reset.'

const describe = (prefs: Prefs): string => {
  const flag = (on: boolean) => (on ? 'on' : 'off')

  return `Tokyo Sakura: ${prefs.mood}, sky ${prefs.sky}, rain ${flag(prefs.rain)}, petals ${flag(prefs.petals)}, react ${flag(prefs.react)}, band ${flag(prefs.band)}, chat ${flag(prefs.chat)}.`
}

/** The settings after `/sakura <args>`, or undefined for words it doesn't know. */
export const change = (prefs: Prefs, args: string): Prefs | undefined => {
  const [name = '', value = '', ...rest] = args.trim().toLowerCase().split(/\s+/)

  if (rest.length > 0) return undefined
  if (name === 'reset' && value === '') return DEFAULTS
  if ((name === 'calm' || name === 'normal' || name === 'lush') && value === '') return { ...prefs, mood: name }
  if (name === 'sky') {
    const sky = SKY_NAMES.find(one => one === value)

    return sky && { ...prefs, sky }
  }
  if ((name === 'rain' || name === 'petals' || name === 'react' || name === 'band' || name === 'chat') && (value === 'on' || value === 'off')) {
    return { ...prefs, [name]: value === 'on' }
  }

  return undefined
}

const minutesAt = (ms: number): number => {
  const date = new Date(ms)

  return date.getHours() * 60 + date.getMinutes()
}

const dress = async ($: EngineInterface, rain: boolean): Promise<void> => {
  // An older build refuses `sound` or `style`: keep whatever it takes.
  for (const look of [{ ...LOOK, style: STYLE, sound: soundFor(rain) }, { ...LOOK, style: STYLE }, LOOK]) {
    try {
      await $.theme.set(look)

      return
    } catch (error) {
      $.ui.log(String(error))
    }
  }
}

const measure = async ($: EngineInterface): Promise<Meter[]> =>
  metersOf(await $.session.usage({ breakdown: 'summary' }), await $.clock.now())

export const register: Register = on => {
  let prefs = DEFAULTS
  let isGust = false
  let isFlurry = false
  let turns = 0
  let meters: Meter[] = []
  let isCompacting = false

  on('session.start', async ($, e, next) => {
    prefs = { ...DEFAULTS, ...((await $.store.get('prefs')) as Partial<Prefs> | undefined) }
    await dress($, prefs.rain)
    await $.command.register({
      name: 'sakura',
      description: 'Change the Tokyo Sakura theme: mood, sky, rain, petals, react, band, chat',
      argumentHint: '[calm|normal|lush|sky|rain|petals|react|band|chat|reset]',
      immediate: true,
    })
    meters = await measure($)
    let drawn = ''
    // The sky and the countdowns move by the minute; most minutes change neither.
    const tick = async () => {
      meters = await measure($)
      const now = sceneFor(prefs, minutesAt(await $.clock.now())) + textOf(meters)
      if (now !== drawn) {
        drawn = now
        $.ui.invalidate('ui.render')
      }
    }
    $.clock.every(60_000, () => void tick().catch(error => $.ui.log(String(error))))

    return next(e)
  })

  on('command.run', { command: 'sakura' }, async ($, e) => {
    if (e.args.trim() === '') {
      return { text: `${describe(prefs)}\n${HELP}` }
    }
    const changed = change(prefs, e.args)

    if (changed === undefined) {
      return { text: HELP }
    }
    const isRainChanged = changed.rain !== prefs.rain
    prefs = changed
    await $.store.set('prefs', prefs)
    if (isRainChanged) {
      await dress($, prefs.rain)
    }
    $.ui.invalidate('ui.render')

    return { text: describe(prefs) }
  })

  on('turn.start', ($, e, next) => {
    if (e.agentId === undefined) {
      turns += 1
      const turn = turns
      isGust = true
      isFlurry = false
      $.ui.invalidate('ui.render')
      // One sweep, then nothing until the turn is done.
      $.clock.after(1200, () => {
        if (turn === turns && isGust) {
          isGust = false
          $.ui.invalidate('ui.render')
        }
      })
    }

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      meters = await measure($)
      const turn = turns
      isGust = false
      isFlurry = e.reason === 'answer'
      $.ui.invalidate('ui.render')
      $.clock.after(2500, () => {
        if (turn === turns && isFlurry) {
          isFlurry = false
          $.ui.invalidate('ui.render')
        }
      })
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.plugin !== 'tokyo-sakura') {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)
    const scene = sceneFor(prefs, minutesAt(await $.clock.now()))
    const values = {
      amount: prefs.petals ? AMOUNT[prefs.mood] : 0,
      gust: prefs.react && isGust ? 1 : 0,
      flurry: prefs.react && isFlurry ? 1 : 0,
    }

    return (
      <Shader module="./petals.ts" values={values}>
        <Svg source={scene} alt="Cherry blossoms over a neon Tokyo skyline" isInteractive />
      </Shader>
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const theirs = await next(e)

    if (!prefs.band || e.props.hasSurvey || meters.length === 0) {
      return theirs
    }
    const context = meters.find(meter => meter.name === 'context')?.percent ?? 0
    const isNudge = context >= 80
    // A press's work ends with the press, so a timer runs the compaction on its own.
    const compact = () => {
      isCompacting = true
      $.ui.invalidate('ui.render')
      $.clock.after(1, () =>
        $.command
          .run({ command: 'compact' })
          .catch((error: unknown) => $.ui.toast(`Compacting failed: ${String(error)}`))
          .finally(async () => {
            isCompacting = false
            meters = await measure($)
            $.ui.invalidate('ui.render')
          }),
      )
    }
    const { Box, Button, Text } = $.ui.resolve(e)
    const label = isNudge ? 'Compact now' : 'Compact'
    // The word holds the button's place during a turn, so the row keeps its spacing.
    const button =
      e.props.isWorking || isCompacting ? (
        <Text dimColor>{isCompacting ? 'Compacting' : label}</Text>
      ) : (
        <Button key="compact" label={label} plain {...(isNudge ? { variant: 'primary' as const } : { dimColor: true })} onPress={compact} />
      )

    if (e.surface !== 'desktop') {
      return (
        <Box flexDirection="column">
          <Box flexDirection="row" columnGap={3} paddingRight={5}>
            {meters.map(meter => (
              <Text color={colorOf(meter.percent)}>{`❀ ${meter.percent}% ${meter.name}${meter.resets === undefined ? '' : ` · ${meter.resets}`}`}</Text>
            ))}
            {button}
          </Box>
          {theirs}
        </Box>
      )
    }
    const { Svg } = $.ui.resolve({ surface: e.surface, component: 'AbovePrompt' })

    return (
      <Box flexDirection="column">
        <Box {...FRAME} {...EVEN}>
          {meters.map(meter => (
            <Box flexDirection="row" alignItems="center" columnGap={1}>
              <Svg source={blossomSvg(meter.percent)} width={32} height={32} alt={`${meter.name} blossom`} />
              <Box flexDirection="column">
                <Text bold color={colorOf(meter.percent)}>{`${meter.percent}%`}</Text>
                <Text dimColor>{meter.name + (meter.resets === undefined ? '' : ` · ${meter.resets}`)}</Text>
              </Box>
            </Box>
          ))}
          {button}
        </Box>
        {theirs}
      </Box>
    )
  })

  on('ui.render', { component: 'AbovePrompt', plugin: 'ponytail' }, async ($, e, next) => {
    const theirs = await next(e)

    if (!prefs.band || e.surface !== 'desktop' || !hasButton(theirs)) {
      return theirs
    }
    const { Box, Button } = $.ui.resolve(e)
    const fold = async (isFolded: boolean) => {
      prefs = { ...prefs, isFolded }
      $.ui.invalidate('ui.render')
      await $.store.set('prefs', prefs)
    }

    if (prefs.isFolded) {
      return (
        <Box flexDirection="row" marginBottom={0.25}>
          <Box {...FRAME}>
            <Button key="unfold" label="❀ Show Ponytail" plain onPress={() => fold(false)} />
          </Box>
        </Box>
      )
    }

    return (
      <Box flexDirection="column" marginBottom={0.25} {...FRAME}>
        {withLast(restyle(theirs), <Button key="fold" label="Minimize" plain onPress={() => fold(true)} />)}
      </Box>
    )
  }).catch(($, e, next) => next(e))

  // A mod can't restyle the chat box itself, so the blossoms sit on its top corners.
  on('ui.render', { component: 'AbovePromptList' }, async ($, e, next) => {
    const rows = await next(e)

    if (!prefs.chat || e.surface !== 'desktop' || e.props.hasSurvey || e.props.isCollapsed) {
      return rows
    }
    const { Box, Svg } = $.ui.resolve(e)

    return (
      <Box flexDirection="column" rowGap={0.25}>
        {rows}
        <Box flexDirection="row" justifyContent="space-between">
          <Svg source={sprigSvg(false)} width={210} height={30} alt="Cherry blossom branch" />
          <Svg source={sprigSvg(true)} width={210} height={30} alt="Cherry blossom branch" />
        </Box>
      </Box>
    )
  }).catch(($, e, next) => next(e))
}
