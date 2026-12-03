import { readFileSync, writeFileSync } from 'node:fs'
import { geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo'

const W = 1800
const H = 820
const MIN_STEP = 5
const MIN_SIZE = 6

const world = JSON.parse(readFileSync('public/countries/countries.geojson', 'utf8'))
const projection = geoNaturalEarth1().fitExtent(
  [
    [20, 20],
    [W - 20, H - 20],
  ],
  world,
)

let seed = 7
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647 - 0.5
}

function ringsOf(geometry) {
  if (geometry.type === 'Polygon') return geometry.coordinates
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flat()
  return []
}

function simplify(ring) {
  const pts = []
  for (const coord of ring) {
    const p = projection(coord)
    if (!p) continue
    const last = pts[pts.length - 1]
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= MIN_STEP) pts.push(p)
  }
  if (pts.length < 3) return null
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  if (Math.max(...xs) - Math.min(...xs) < MIN_SIZE && Math.max(...ys) - Math.min(...ys) < MIN_SIZE) {
    return null
  }
  return pts
}

function toPath(pts, wobble) {
  return (
    pts
      .map((p, i) => {
        const x = (p[0] + rand() * wobble).toFixed(1)
        const y = (p[1] + rand() * wobble).toFixed(1)
        return `${i ? 'L' : 'M'}${x} ${y}`
      })
      .join('') + 'Z'
  )
}

const rings = world.features.flatMap((f) => ringsOf(f.geometry)).map(simplify).filter(Boolean)
const main = rings.map((r) => toPath(r, 1.2)).join('')
const sketch = rings.map((r) => toPath(r, 2.6)).join('')
const graticule = geoPath(projection.precision(2)).digits(1)(geoGraticule10())

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<g fill="none" stroke="#382e2b" stroke-linecap="round" stroke-linejoin="round">
<path d="${graticule}" stroke-width="0.6" stroke-dasharray="2 6" opacity="0.18"/>
<path d="${sketch}" stroke-width="0.7" opacity="0.14"/>
<path d="${main}" stroke-width="1.1" opacity="0.26"/>
</g>
</svg>
`

writeFileSync('public/assets/world-doodle.svg', svg)
console.log(`${rings.length} rings, ${(svg.length / 1024).toFixed(0)} KiB`)
