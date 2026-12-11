function channel(value: number) {
  const c = value / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16)
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}

export function contrastRatio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

export const palette = {
  teal: '#10252c',
  tealRaised: '#183640',
  gold: '#c5a66f',
  goldInk: '#7f6130',
  ivory: '#f6f3ee',
  card: '#fffdf9',
  onDark: '#f3efe7',
  mutedOnLight: '#56666b',
  mutedOnDark: '#a9b5b8',
  inputBorder: '#7c878a',
  success: '#2f6b3f',
  warning: '#8a5a00',
  error: '#b3261e',
  errorOnDark: '#f2a097',
} as const

type Pair = { label: string; fg: string; bg: string; kind: 'text' | 'ui' }

export const contrastPairs: Pair[] = [
  { label: 'Body text on light surface', fg: palette.teal, bg: palette.ivory, kind: 'text' },
  { label: 'Muted text on light surface', fg: palette.mutedOnLight, bg: palette.ivory, kind: 'text' },
  { label: 'Gold text on light (gold ink)', fg: palette.goldInk, bg: palette.ivory, kind: 'text' },
  { label: 'Text on dark surface', fg: palette.onDark, bg: palette.teal, kind: 'text' },
  { label: 'Muted text on dark surface', fg: palette.mutedOnDark, bg: palette.teal, kind: 'text' },
  { label: 'Gold text on dark surface', fg: palette.gold, bg: palette.teal, kind: 'text' },
  { label: 'Gold text on raised dark card', fg: palette.gold, bg: palette.tealRaised, kind: 'text' },
  { label: 'Primary button (ivory on teal)', fg: palette.ivory, bg: palette.teal, kind: 'text' },
  { label: 'Gold button (teal on gold)', fg: palette.teal, bg: palette.gold, kind: 'text' },
  { label: 'Success text on light', fg: palette.success, bg: palette.ivory, kind: 'text' },
  { label: 'Warning text on light', fg: palette.warning, bg: palette.ivory, kind: 'text' },
  { label: 'Error text on light', fg: palette.error, bg: palette.ivory, kind: 'text' },
  { label: 'Error text on dark', fg: palette.errorOnDark, bg: palette.teal, kind: 'text' },
  { label: 'Input border on light', fg: palette.inputBorder, bg: palette.ivory, kind: 'ui' },
  { label: 'Focus ring on light (gold ink)', fg: palette.goldInk, bg: palette.ivory, kind: 'ui' },
  { label: 'Focus ring on dark (gold)', fg: palette.gold, bg: palette.teal, kind: 'ui' },
  { label: 'Gold on light (decoration only)', fg: palette.gold, bg: palette.ivory, kind: 'ui' },
]

export function passes(pair: Pair) {
  return contrastRatio(pair.fg, pair.bg) >= (pair.kind === 'text' ? 4.5 : 3)
}
