import type { SessionUsage } from 'claude-code'

export type Meter = { name: string; percent: number; resets?: string }

const NAMES: Record<string, string> = { five_hour: '5-hour', seven_day: 'weekly' }

const timeLeft = (ms: number): string => {
  const minutes = Math.ceil(ms / 60_000)
  if (minutes <= 0) return 'now'
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  if (days > 0) return `${days}d ${hours}h`

  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}

const whole = (percent: number) => Math.max(0, Math.min(100, Math.round(percent)))

export const metersOf = (usage: SessionUsage, now: number): Meter[] => {
  const { tokens, window, percent, breakdown } = usage.context
  // Auto-compact set below the whole window is what the session runs into first.
  const compactsAt = breakdown?.rawMaxTokens
  const context =
    tokens !== undefined && compactsAt !== undefined && compactsAt > 0 && compactsAt < window
      ? (tokens / compactsAt) * 100
      : percent

  return [
    ...(context === undefined || context === null ? [] : [{ name: 'context', percent: whole(context) }]),
    ...usage.rateLimits.map(limit => {
      const resetsAt = limit.resetsAt === undefined ? NaN : Date.parse(limit.resetsAt)

      return {
        name: NAMES[limit.kind] ?? limit.kind.replace(/_/g, ' ').slice(0, 14),
        percent: whole(limit.percentUsed),
        ...(Number.isNaN(resetsAt) ? {} : { resets: timeLeft(resetsAt - now) }),
      }
    }),
  ]
}

export const colorOf = (percent: number): string => (percent >= 95 ? '#f7768e' : percent >= 80 ? '#e8c08a' : '#f4a7c4')

export const PETAL = 'M0 0C-7.5 -4 -6.5 -12.5 -2 -14.5L0 -12.2L2 -14.5C6.5 -12.5 7.5 -4 0 0Z'

/** A cherry blossom for one meter: a petal opens for every 20 percent. */
export const blossomSvg = (percent: number): string => {
  const color = colorOf(percent)
  const petals = [0, 1, 2, 3, 4].map(k => {
    const open = Math.max(0, Math.min(1, percent / 20 - k))
    const bloom = open > 0 ? `<path d="${PETAL}" transform="scale(${open.toFixed(2)})" fill="${color}"/>` : ''

    return `<g transform="rotate(${k * 72})"><path d="${PETAL}" fill="${color}" fill-opacity=".1" stroke="${color}" stroke-opacity=".45" stroke-width=".8"/>${bloom}</g>`
  })

  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="-16 -16 32 32">${petals.join('')}<circle r="2.2" fill="#b8456f"/></svg>`
}

export const textOf = (meters: readonly Meter[]): string =>
  meters.map(meter => `${meter.name} ${meter.percent}%${meter.resets === undefined ? '' : `, resets in ${meter.resets}`}`).join('; ')
