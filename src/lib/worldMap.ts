export type WorldMapData = {
  width: number
  height: number
  base: string
  countries: Record<string, { d: string; c: [number, number] }>
}

let pending: Promise<WorldMapData> | null = null

export function loadWorldMap(): Promise<WorldMapData> {
  pending ??= fetch(`${import.meta.env.BASE_URL}assets/world-map.json`).then((res) => {
    if (!res.ok) throw new Error('world map')
    return res.json() as Promise<WorldMapData>
  })
  pending.catch(() => {
    pending = null
  })
  return pending
}
