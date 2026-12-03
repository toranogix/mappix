import { readFileSync, writeFileSync } from 'node:fs'
import { geoEqualEarth, geoNaturalEarth1 } from 'd3-geo'

const W = 1600
const H = 820
const STEP = 2
const MIN_SIZE = 1.5

const world = JSON.parse(readFileSync('public/countries/countries.geojson', 'utf8'))
const ids = new Set([...readFileSync('src/data/countries.ts', 'utf8').matchAll(/id: '([A-Z]{2})'/g)].map((m) => m[1]))
const ALIASES = { France: 'FR', Norway: 'NO', Taiwan: 'TW' }

const projection = geoNaturalEarth1().fitExtent(
  [
    [10, 10],
    [W - 10, H - 10],
  ],
  world,
)
const equalArea = geoEqualEarth()

function idOf(props) {
  const raw = props?.['ISO3166-1-Alpha-2']
  if (raw && ids.has(raw)) return raw
  const alias = ALIASES[props?.name]
  return alias && ids.has(alias) ? alias : null
}

function ringsOf(geometry) {
  if (geometry.type === 'Polygon') return geometry.coordinates
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flat()
  return []
}

function planarArea(pts) {
  let a = 0
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[(i + 1) % pts.length]
    a += x1 * y2 - x2 * y1
  }
  return Math.abs(a) / 2
}

function project(ring) {
  const pts = []
  for (const coord of ring) {
    const p = projection(coord)
    if (!p) continue
    const last = pts[pts.length - 1]
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= STEP) pts.push(p)
  }
  return pts
}

function ringPath(pts) {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') + 'Z'
}

function bigEnough(pts) {
  if (pts.length < 3) return false
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  return Math.max(...xs) - Math.min(...xs) >= MIN_SIZE || Math.max(...ys) - Math.min(...ys) >= MIN_SIZE
}

let base = ''
const countries = {}
const areas = {}

for (const feature of world.features) {
  const id = idOf(feature.properties)
  const rings = ringsOf(feature.geometry)
  const projected = rings.map(project)

  if (!id) {
    base += projected.filter(bigEnough).map(ringPath).join('')
    continue
  }

  const main = rings
    .map((r) => r.map((c) => projection(c)).filter(Boolean))
    .sort((a, b) => planarArea(b) - planarArea(a))[0]
  const cx = main.reduce((s, p) => s + p[0], 0) / main.length
  const cy = main.reduce((s, p) => s + p[1], 0) / main.length

  const entry = countries[id] ?? { d: '', c: [+cx.toFixed(1), +cy.toFixed(1)] }
  entry.d += projected.filter((pts) => pts.length >= 3).map(ringPath).join('')
  countries[id] = entry

  areas[id] = (areas[id] ?? 0) + rings.reduce((s, r) => s + planarArea(r.map((c) => equalArea(c))), 0)
}

const DOT = 3
for (const entry of Object.values(countries)) {
  const xs = [...entry.d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)]
  const w = xs.length ? Math.max(...xs.map((m) => +m[1])) - Math.min(...xs.map((m) => +m[1])) : 0
  const h = xs.length ? Math.max(...xs.map((m) => +m[2])) - Math.min(...xs.map((m) => +m[2])) : 0
  if (w < DOT * 2 && h < DOT * 2) {
    const [x, y] = entry.c
    entry.d += `M${x - DOT} ${y}a${DOT} ${DOT} 0 1 0 ${DOT * 2} 0a${DOT} ${DOT} 0 1 0 ${-DOT * 2} 0Z`
  }
}

writeFileSync('public/assets/world-map.json', JSON.stringify({ width: W, height: H, base, countries }))

const ranked = Object.keys(areas).sort((a, b) => areas[b] - areas[a])
writeFileSync(
  'src/data/sizeRank.ts',
  `export const SIZE_RANK: Record<string, number> = {\n${ranked.map((id, i) => `  ${id}: ${i + 1},`).join('\n')}\n}\n`,
)

const missing = [...ids].filter((id) => !countries[id])
console.log(`${Object.keys(countries).length} countries, missing: ${missing.join(', ') || 'none'}`)
console.log(`easy: ${ranked.slice(0, 8).join(' ')} … hard: ${ranked.slice(-8).join(' ')}`)
