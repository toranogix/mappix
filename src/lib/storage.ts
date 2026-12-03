import type { GameMode } from './modes'

const PLAYER_KEY = 'mappix-player-name'

export function getStoredPlayerName(): string {
  return localStorage.getItem(PLAYER_KEY) ?? ''
}

export function setStoredPlayerName(name: string) {
  localStorage.setItem(PLAYER_KEY, name.trim().slice(0, 20))
}

export function clearStoredPlayerName() {
  localStorage.removeItem(PLAYER_KEY)
}

export type ResultDetail = {
  countryId?: string
  countryName: string
  guess: string | null
  correct: boolean
  points: number
}

export type GameResult = {
  score: number
  countriesFound: number
  answered: number
  skipped: number
  bestStreak?: number
  previousBest?: number | null
  mode?: GameMode
  playerName: string
  playedAt: number
  details: ResultDetail[]
}

const RESULT_KEY = 'mappix-last-result'

export function saveGameResult(result: Omit<GameResult, 'playedAt'> & { playedAt?: number }) {
  const full: GameResult = { ...result, playedAt: result.playedAt ?? Date.now() }
  sessionStorage.setItem(RESULT_KEY, JSON.stringify(full))
}

export function loadGameResult(): GameResult | null {
  const raw = sessionStorage.getItem(RESULT_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as GameResult
  } catch {
    return null
  }
}

const BEST_KEY = 'mappix-best-scores'

function readBests(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY) ?? '{}') as Record<string, number>
  } catch {
    return {}
  }
}

function bestKey(playerName: string, mode: string) {
  const name = playerName.trim().toLowerCase()
  return mode === 'world:all' ? name : `${name}|${mode}`
}

export function getBestScore(playerName: string, mode: string): number | null {
  return readBests()[bestKey(playerName, mode)] ?? null
}

export function recordBestScore(playerName: string, score: number, mode: string) {
  const bests = readBests()
  const key = bestKey(playerName, mode)
  if (score > (bests[key] ?? -1)) {
    bests[key] = score
    localStorage.setItem(BEST_KEY, JSON.stringify(bests))
  }
}
