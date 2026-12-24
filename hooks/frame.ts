import type { RenderNode } from 'claude-code'

import { PETAL } from './band'

/** The box both bands share. */
export const FRAME = { borderStyle: 'round', borderColor: '#7a4a63', backgroundColor: '#1f1b2a', paddingX: 2, paddingY: 0.25 } as const

/** Even gaps from edge to edge, on a second line where one is too narrow. */
export const EVEN = { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 1 } as const

// Added after the drawing's own rules, so these win in both color schemes.
const METRICS = '.l,.s{fill:#cbb8c9}.v{fill:#f6e6ef}.d{stroke:#f4a7c4;stroke-opacity:.25}.b{fill:#f4a7c4}.warning{fill:#e8c08a}.success{fill:#a6d189}.error{fill:#f7768e}'

export const hasButton = (node: RenderNode): boolean =>
  typeof node !== 'string' && (node.type === 'Button' || ('children' in node && (node.children ?? []).some(hasButton)))

const isSpacer = (node: RenderNode): boolean =>
  typeof node !== 'string' && node.type === 'Box' && node.props?.flexGrow !== undefined && (node.children ?? []).length === 0

/** Ponytail's own row in the sakura look. Its buttons stay its own, so they keep working. */
export const restyle = (node: RenderNode): RenderNode => {
  if (typeof node === 'string') return node === '●' ? '❀' : node
  if (node.type === 'Svg') {
    return { ...node, props: { ...node.props, source: node.props.source.replace('</style>', `${METRICS}</style>`) } }
  }
  if (node.type !== 'Box' && node.type !== 'Text' && node.type !== 'Button') return node
  if (node.children === undefined) return node
  const children = node.children.map(restyle)
  if (node.type !== 'Box' || !node.children.some(isButton)) {
    return { ...node, children } as RenderNode
  }
  const { gap: _gap, ...props } = node.props ?? {}

  return { ...node, props: { ...props, ...EVEN }, children: children.filter(child => !isSpacer(child)) }
}

const isButton = (node: RenderNode): boolean => typeof node !== 'string' && node.type === 'Button'

/** `node` with `last` at the end of its first row of buttons. */
export const withLast = (node: RenderNode, last: RenderNode): RenderNode => {
  if (typeof node === 'string' || node.type !== 'Box' || node.children === undefined) return node
  if (node.children.some(isButton)) return { ...node, children: [...node.children, last] }
  const at = node.children.findIndex(hasButton)

  return { ...node, children: node.children.map((child, i) => (i === at ? withLast(child, last) : child)) }
}

const blossom = (x: number, y: number, size: number, turn: number, color: string) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${[0, 72, 144, 216, 288].map(at => `<path d="${PETAL}" transform="rotate(${at})" fill="${color}"/>`).join('')}<circle r="2.4" fill="#b8456f"/></g>`

const bud = (x: number, y: number, turn: number) => `<path d="${PETAL}" transform="translate(${x} ${y}) rotate(${turn}) scale(.42)" fill="#e58fb2"/>`

/** A blossom branch for one top corner of the chat box. */
export const sprigSvg = (isRight: boolean): string => {
  const art = [
    '<g fill="none" stroke="#7a5263" stroke-linecap="round"><path d="M0 27C30 25 52 17 88 19S150 25 196 14" stroke-width="2.6"/><path d="M62 19C74 12 84 8 98 7M128 22C142 24 156 26 170 25" stroke-width="1.5"/></g>',
    bud(98, 7, 70),
    bud(170, 25, 100),
    bud(196, 14, 75),
    blossom(16, 17, 0.86, 10, '#f4a7c4'),
    blossom(42, 19, 0.58, 40, '#f9cfe0'),
    blossom(74, 13, 0.7, 25, '#f4a7c4'),
    blossom(112, 19, 0.62, 5, '#f9cfe0'),
    blossom(148, 18, 0.5, 50, '#f4a7c4'),
  ].join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="30" viewBox="0 0 210 30"><g${isRight ? ' transform="translate(210 0) scale(-1 1)"' : ''}>${art}</g></svg>`
}
