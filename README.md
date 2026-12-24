# Tokyo Sakura

A dark Claude Code theme for the Claude desktop app: a neon Tokyo skyline, cherry blossoms and plum surfaces.

[![Cherry blossoms over a neon Tokyo skyline at night](docs/preview.svg)](https://youtu.be/caLHXGGWMLo)

**[Watch the feature video on YouTube](https://youtu.be/caLHXGGWMLo)** (54 seconds, with sound). It recreates the app to show each feature, so small details may differ.

- A skyline whose sky follows your clock: night, dawn, day and dusk
- Petals that trail the pointer, sweep across when a turn starts and fall when it ends
- A usage band above the prompt: one blossom each for context and your rate limits, plus a Compact button
- Rain, wind chime and bell sounds, where your version of the app supports theme sounds

## Install

**Desktop app:** click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `Kronoshus/tokyo-sakura`, then **Add plugin**.

**At the prompt of a terminal session** (answer `y` to add the marketplace, then pick a scope):

```
/plugin install tokyo-sakura --marketplace Kronoshus/tokyo-sakura
```

**From a shell:**

```
claude plugin install tokyo-sakura --marketplace Kronoshus/tokyo-sakura
```

Start a new session if the theme doesn't appear. The full look is for the desktop app; a terminal shows only part of it. Built and tested on Claude Code 2.1.356.

## Settings

Type `/sakura` to see the current settings.

| Command | What it does |
| --- | --- |
| `/sakura calm`, `normal` or `lush` | How many petals fall |
| `/sakura sky auto`, `dawn`, `day`, `dusk` or `night` | Follow the clock, or hold one sky |
| `/sakura rain on` or `off` | Rain in the scene and its sound |
| `/sakura petals on` or `off` | Moving petals |
| `/sakura react on` or `off` | Petals when a turn starts and ends |
| `/sakura band on` or `off` | The usage band |
| `/sakura chat on` or `off` | Blossom branches over the chat box |
| `/sakura reset` | Back to the defaults |

If you also use the Ponytail plugin, its row is restyled to match and can be minimized.

## Remove

```
claude plugin uninstall tokyo-sakura@tokyo-sakura
```

## Development

```
claude plugin validate .
claude plugin test .
```

`hooks/scene.ts` is generated: edit `scripts/scene.mjs`, then run `node scripts/scene.mjs`.

## License

[MIT](LICENSE), except `hooks/make-colors.js` and `hooks/make-colors.d.ts`. Those two are Anthropic's, copied unchanged from Claude Code's plugin toolkit, and this license does not cover them.

This is a fan-made theme, not affiliated with or endorsed by Anthropic.
