import type { ThemeSound } from 'claude-code'

// Rain on leaves with a far-off wind chime, and a small bell for each moment.
export const soundFor = (rain: boolean): ThemeSound => ({
  ambience: {
    reverb: 0.35,
    layers: [
      ...(rain
        ? ([
            { wave: 'pink', drone: true, gain: 0.16, filter: { type: 'lowpass', hz: 1400, to: 2200 } },
            { wave: 'crackle', drone: true, gain: 0.1, filter: { type: 'highpass', hz: 900 } },
          ] as const)
        : []),
      { wave: 'bell', notes: ['D5', 'F5', 'G5', 'A5', 'C6'], scatter: 0.04, gain: 0.07, attack: 0.02, release: 2.5 },
    ],
  },
  cues: {
    send: { reverb: 0.2, layers: [{ wave: 'sine', notes: ['A4', 'D5'], step: 0.07, gain: 0.16, attack: 0.01, release: 0.3 }] },
    done: { reverb: 0.4, layers: [{ wave: 'bell', notes: ['D5', 'G5', 'A5'], step: 0.13, gain: 0.2, attack: 0.01, release: 1.4 }] },
    error: { reverb: 0.2, layers: [{ wave: 'triangle', notes: ['F4', 'D4'], step: 0.16, gain: 0.18, attack: 0.02, release: 0.6 }] },
  },
})
