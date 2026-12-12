// Generates the logo-direction marks for /brand: SVG variants plus PNG icons at 16, 32, 180, 512 and a 400px avatar.
// Run: node scripts/generate-brand.mjs
import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const TEAL = '#10252c'
const GOLD = '#c5a66f'
const IVORY = '#f6f3ee'

// Each mark is drawn on a 64x64 grid with strokes only (no fonts), so it renders identically everywhere.
// `bold` thickens strokes for the 16/32px icons, where hairlines disappear.
const marks = {
  a: ({ ink, detail, bold }) => {
    const letter = bold ? 6 : 3
    // Small icons drop the ring: at 16px a ring around the letters reads as "@".
    const ring = bold
      ? ''
      : `<circle cx="32" cy="32" r="29" fill="none" stroke="${ink}" stroke-width="1.6"/>
         <circle cx="32" cy="32" r="25.5" fill="none" stroke="${detail}" stroke-width="0.8"/>`
    const s = bold ? 1.25 : 1
    return `${ring}
      <g transform="translate(32 32) scale(${s}) translate(-32 -32)">
        <path d="M30.5 23.5 A11 11 0 1 0 30.5 40.5" fill="none" stroke="${ink}" stroke-width="${letter / s}" stroke-linecap="butt"/>
        <path d="M37 21 V43 H46.5" fill="none" stroke="${detail === ink ? ink : detail}" stroke-width="${letter / s}" stroke-linecap="butt" stroke-linejoin="miter"/>
      </g>`
  },
  b: ({ ink, detail, bold }) => `
      <path d="M43.5 19.5 A17.5 17.5 0 1 0 43.5 44.5" fill="none" stroke="${ink}" stroke-width="${bold ? 6.5 : 4}" stroke-linecap="butt"/>
      <rect x="${bold ? 39 : 40}" y="${bold ? 25 : 26}" width="${bold ? 14 : 12}" height="${bold ? 14 : 12}" transform="rotate(45 ${bold ? 46 : 46} 32)" fill="${detail}"/>`,
  c: ({ ink, detail, bold }) => {
    const w = bold ? 4.5 : 2.6
    return `
      <rect x="${bold ? 25 : 26.5}" y="4" width="${bold ? 14 : 11}" height="${bold ? 8 : 6.5}" rx="1.2" fill="${ink}"/>
      <rect x="${bold ? 29 : 29.5}" y="${bold ? 11 : 10}" width="${bold ? 6 : 5}" height="5" fill="${ink}"/>
      <circle cx="32" cy="38" r="${bold ? 20.5 : 21.5}" fill="none" stroke="${ink}" stroke-width="${w}"/>
      <rect x="${bold ? 29.5 : 30.6}" y="${bold ? 21.5 : 21}" width="${bold ? 5 : 2.8}" height="${bold ? 8 : 7}" fill="${detail}"/>
      <circle cx="32" cy="38" r="${bold ? 3.5 : 2.4}" fill="${ink}"/>
      ${bold ? '' : `<path d="M32 38 L41 44" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>`}`
  },
}

const svg = (body, { bg, rounded = false, size = 64, pad = 0 } = {}) => {
  const inner = 64 - pad * 2
  const background = bg ? `<rect width="64" height="64" ${rounded ? 'rx="14"' : ''} fill="${bg}"/>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">${background}<g transform="translate(${pad} ${pad}) scale(${inner / 64})">${body}</g></svg>`
}

for (const [id, draw] of Object.entries(marks)) {
  const dir = `public/brand/${id}`
  await mkdir(dir, { recursive: true })

  const variants = {
    'mark-full.svg': svg(draw({ ink: TEAL, detail: GOLD, bold: false })),
    'mark-mono.svg': svg(draw({ ink: TEAL, detail: TEAL, bold: false })),
    'mark-reverse.svg': svg(draw({ ink: IVORY, detail: GOLD, bold: false }), { bg: TEAL }),
    'icon.svg': svg(draw({ ink: IVORY, detail: GOLD, bold: true }), { bg: TEAL, rounded: true, pad: 9 }),
    'icon-small.svg': svg(draw({ ink: IVORY, detail: GOLD, bold: true }), { bg: TEAL, rounded: true, pad: 4 }),
    'avatar.svg': svg(draw({ ink: GOLD, detail: IVORY, bold: false }), { bg: TEAL, pad: 16 }),
  }
  for (const [name, content] of Object.entries(variants)) await writeFile(`${dir}/${name}`, content)

  const render = (source, size, file) =>
    sharp(Buffer.from(source), { density: Math.max(72, (size / 64) * 72 * 4) }).resize(size, size).png().toFile(`${dir}/${file}`)

  await render(variants['icon-small.svg'], 16, 'icon-16.png')
  await render(variants['icon-small.svg'], 32, 'icon-32.png')
  await render(variants['icon.svg'], 180, 'icon-180.png')
  await render(variants['icon.svg'], 512, 'icon-512.png')
  await render(variants['avatar.svg'], 400, 'avatar-400.png')
}

console.log('Brand marks written to public/brand/{a,b,c}')
