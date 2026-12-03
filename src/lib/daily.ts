// Daily challenge: same countries for everyone on a given date, one attempt
import type { Messages } from './i18n'

export const DAILY_COUNT = 10

const LAUNCH = Date.UTC(2026, 11, 1)
const DAY_MS = 86_400_000

const RECORD_PREFIX = 'mappix-daily-'
const STREAK_KEY = 'mappix-daily-streak'


export type DailySquare = 'hit' | 'hint' | 'miss' | 'skip'


export type DailyRecord = {
  date: string
  number: number
  score: number
  found: number
  bestStreak: number
  squares: DailySquare[]
  finished: boolean
}

type StreakState = { last: string; count: number; best: number }

function pad(n: number) {
  return String(n).padStart(2, '0')
}

/** Local calendar date, YYYY-MM-DD */
export function todayKey(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function keyToUtc(key: string): number {
  const [y, m, d] = key.split('-').map(Number)
  return Date.UTC(y!, m! - 1, d!)
}

function shiftKey(key: string, days: number): string {
  const d = new Date(keyToUtc(key) + days * DAY_MS)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

export function puzzleNumber(key: string): number {
  return Math.floor((keyToUtc(key) - LAUNCH) / DAY_MS) + 1
}

function hashString(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The day's countries: a seeded shuffle, so every player gets the same list in the same order */
export function dailyCountryIds(key: string, availableIds: string[]): string[] {
  const ids = [...new Set(availableIds)].sort()
  const rand = mulberry32(hashString(`mappix:${key}`))
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j]!, ids[i]!]
  }
  return ids.slice(0, DAILY_COUNT)
}

export function getDailyRecord(key: string): DailyRecord | null {
  try {
    const raw = localStorage.getItem(RECORD_PREFIX + key)
    return raw ? (JSON.parse(raw) as DailyRecord) : null
  } catch {
    return null
  }
}

export function saveDailyRecord(record: DailyRecord) {
  localStorage.setItem(RECORD_PREFIX + record.date, JSON.stringify(record))
}

function readStreak(): StreakState | null {
  try {
    const raw = localStorage.getItem(STREAK_KEY)
    return raw ? (JSON.parse(raw) as StreakState) : null
  } catch {
    return null
  }
}

/** Counts the day as played. Call once when the attempt starts */
export function markDayPlayed(key: string) {
  const prev = readStreak()
  if (prev?.last === key) return
  const count = prev?.last === shiftKey(key, -1) ? prev.count + 1 : 1
  const best = Math.max(prev?.best ?? 0, count)
  localStorage.setItem(STREAK_KEY, JSON.stringify({ last: key, count, best }))
}

/** Current run of consecutive days played; still alive if the last day played was yesterday */
export function getDayStreak(key = todayKey()): { count: number; best: number } {
  const s = readStreak()
  if (!s) return { count: 0, best: 0 }
  const alive = s.last === key || s.last === shiftKey(key, -1)
  return { count: alive ? s.count : 0, best: s.best }
}

export function msUntilTomorrow(now = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return next.getTime() - now.getTime()
}

const SQUARE: Record<DailySquare, string> = { hit: '🟩', hint: '🟨', miss: '🟥', skip: '⬜' }

export function squaresText(squares: DailySquare[]): string {
  return squares.map((s) => SQUARE[s]).join('')
}

export function shareText(t: Messages, record: DailyRecord, streak: number, url: string, pts: string): string {
  return [
    t.daily.shareText(record.number),
    `${record.found}/${record.squares.length} · ${record.score} ${pts}${streak > 1 ? ` ·  ${streak}` : ''}`,
    url,
  ].join('\n')
}
