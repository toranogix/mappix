import { geoArea, geoCentroid, geoDistance, geoMercator, geoPath } from 'd3-geo'
import type { Feature, FeatureCollection, Geometry, Polygon, Position } from 'geojson'
import { PLAYABLE_IDS } from '../data/countries'

type CountryProps = {
  name?: string
  'ISO3166-1-Alpha-2'?: string
  'ISO3166-1-Alpha-3'?: string
}

export type CountryFeature = Feature<Geometry, CountryProps> & {
  id: string
}

const NAME_TO_ISO2: Record<string, string> = {
  France: 'FR',
  Norway: 'NO',
  Taiwan: 'TW',
}

let cachedFeatures: CountryFeature[] | null = null


// Resolve ISO2 code
function resolveIso2(props: CountryProps | null | undefined): string | null {
  const raw = props?.['ISO3166-1-Alpha-2']
  if (raw && raw !== '-99' && PLAYABLE_IDS.has(raw)) return raw

  const name = props?.name
  if (name && NAME_TO_ISO2[name] && PLAYABLE_IDS.has(NAME_TO_ISO2[name])) {
    return NAME_TO_ISO2[name]
  }
  return null
}


// Load country features
export async function loadCountryFeatures(): Promise<CountryFeature[]> {
  if (cachedFeatures) return cachedFeatures

  const res = await fetch(`${import.meta.env.BASE_URL}countries/countries.geojson`)
  if (!res.ok) throw new Error('Impossible de charger les contours des pays')

  const collection = (await res.json()) as FeatureCollection<Geometry, CountryProps>

  const list: CountryFeature[] = []
  for (const f of collection.features) {
    const iso2 = resolveIso2(f.properties)
    if (!iso2) continue
    list.push({
      type: 'Feature',
      id: iso2,
      geometry: f.geometry,
      properties: f.properties ?? {},
    })
  }

  cachedFeatures = list
  return list
}


// Get feature by ID
export function getFeatureById(
  features: CountryFeature[],
  id: string,
): CountryFeature | undefined {
  return features.find((f) => f.id === id)
}


const SPREAD = 5

function mainland(country: CountryFeature): CountryFeature {
  const g = country.geometry
  if (g.type !== 'MultiPolygon' || g.coordinates.length < 2) return country
  const polygons: Polygon[] = g.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates }))
  const main = polygons.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a))
  const center = geoCentroid(main)
  const radius = Math.max(...main.coordinates[0].map((p: Position) => geoDistance(center, p as [number, number])))
  const kept = polygons.filter((p) => geoDistance(center, geoCentroid(p)) <= radius * SPREAD)
  return { ...country, geometry: { type: 'MultiPolygon', coordinates: kept.map((p) => p.coordinates) } }
}

// Build an SVG path fitted to the viewBox
export function mapPath(
  country: CountryFeature,
  width = 400,
  height = 350,
  padding = 28,
): string {
  const shape = mainland(country)
  const [lon] = geoCentroid(shape)
  const projection = geoMercator().rotate([-lon, 0]).fitExtent(
    [
      [padding, padding],
      [width - padding, height - padding],
    ],
    shape,
  )
  return geoPath(projection)(shape) ?? ''
}

// Pick a random country ID
export function pickRandomCountryId(
  pool: string[],
  exclude: Set<string>,
): string | null {
  const available = pool.filter((id) => !exclude.has(id))
  if (available.length === 0) return null
  const idx = Math.floor(Math.random() * available.length)
  return available[idx]!
}
