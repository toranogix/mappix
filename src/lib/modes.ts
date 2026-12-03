import { COUNTRIES } from '../data/countries'
import { COUNTRY_REGION, type Region } from '../data/countryInfo'
import { SIZE_RANK } from '../data/sizeRank'

export type RegionChoice = 'world' | Region
export type LevelChoice = 'all' | 'easy' | 'medium' | 'hard'
export type GameMode = { region: RegionChoice; level: LevelChoice }

export const REGIONS: RegionChoice[] = ['world', 'africa', 'americas', 'asia', 'europe']
export const LEVELS: LevelChoice[] = ['all', 'easy', 'medium', 'hard']

const LEVEL_INDEX: Record<Exclude<LevelChoice, 'all'>, number> = { easy: 0, medium: 1, hard: 2 }
const MODE_KEY = 'mappix-mode'

export const DEFAULT_MODE: GameMode = { region: 'world', level: 'all' }

export function parseMode(params: URLSearchParams): GameMode {
  const region = params.get('r') as RegionChoice
  const level = params.get('l') as LevelChoice
  return {
    region: REGIONS.includes(region) ? region : 'world',
    level: LEVELS.includes(level) ? level : 'all',
  }
}

export function modeQuery(mode: GameMode): string {
  return isRanked(mode) ? '' : `?r=${mode.region}&l=${mode.level}`
}

export function isRanked(mode: GameMode): boolean {
  return mode.region === 'world' && mode.level === 'all'
}

export function modeKey(mode: GameMode): string {
  return `${mode.region}:${mode.level}`
}

export function poolFor(mode: GameMode): string[] {
  const inRegion = COUNTRIES.map((c) => c.id).filter(
    (id) => mode.region === 'world' || COUNTRY_REGION[id] === mode.region,
  )
  if (mode.level === 'all') return inRegion
  const bySize = inRegion.sort((a, b) => (SIZE_RANK[a] ?? 999) - (SIZE_RANK[b] ?? 999))
  const third = Math.ceil(bySize.length / 3)
  const start = LEVEL_INDEX[mode.level] * third
  return bySize.slice(start, start + third)
}

export function getLastMode(): GameMode {
  try {
    return parseMode(new URLSearchParams(localStorage.getItem(MODE_KEY) ?? ''))
  } catch {
    return DEFAULT_MODE
  }
}

export function setLastMode(mode: GameMode) {
  localStorage.setItem(MODE_KEY, `r=${mode.region}&l=${mode.level}`)
}
