import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export type ScoreRow = {
  id: string
  player_name: string
  score: number
  countries_found: number
  created_at: string
}

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!)
  : null

const LOCAL_KEY = 'mappix-local-scores'

function readLocalScores(): ScoreRow[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    return raw ? (JSON.parse(raw) as ScoreRow[]) : []
  } catch {
    return []
  }
}

function writeLocalScores(rows: ScoreRow[]) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(rows.slice(0, 50)))
}

export async function submitScore(input: {
  playerName: string
  score: number
  countriesFound: number
}): Promise<{ ok: boolean; error?: string }> {
  const payload = {
    player_name: input.playerName.trim().slice(0, 20),
    score: input.score,
    countries_found: input.countriesFound,
  }

  if (supabase) {
    const { error } = await supabase.from('scores').insert(payload)
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  }

  const row: ScoreRow = {
    id: crypto.randomUUID(),
    ...payload,
    created_at: new Date().toISOString(),
  }
  const existing = readLocalScores()
  existing.push(row)
  existing.sort((a, b) => b.score - a.score)
  writeLocalScores(existing)
  return { ok: true }
}

export type Period = 'day' | 'week' | 'all'

export function periodStart(period: Period, now = new Date()): Date | null {
  if (period === 'all') return null
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (period === 'week') start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

function localRows(period: Period): ScoreRow[] {
  const since = periodStart(period)
  const rows = readLocalScores()
  return since ? rows.filter((r) => new Date(r.created_at) >= since) : rows
}

export async function fetchLeaderboard(limit = 20, period: Period = 'all'): Promise<ScoreRow[]> {
  if (supabase) {
    let query = supabase
      .from('scores')
      .select('id, player_name, score, countries_found, created_at')
      .order('score', { ascending: false })
      .limit(limit)
    const since = periodStart(period)
    if (since) query = query.gte('created_at', since.toISOString())

    const { data, error } = await query
    if (error) throw new Error(error.message)
    return data ?? []
  }

  return localRows(period).slice(0, limit)
}

export type Standing = {
  rank: number
  nextScore: number | null
}

export async function fetchStanding(score: number, period: Period): Promise<Standing> {
  const since = periodStart(period)

  if (supabase) {
    let above = supabase
      .from('scores')
      .select('id', { count: 'exact', head: true })
      .gt('score', score)
    let next = supabase
      .from('scores')
      .select('score')
      .gt('score', score)
      .order('score', { ascending: true })
      .limit(1)
    if (since) {
      above = above.gte('created_at', since.toISOString())
      next = next.gte('created_at', since.toISOString())
    }

    const [countRes, nextRes] = await Promise.all([above, next])
    if (countRes.error) throw new Error(countRes.error.message)
    if (nextRes.error) throw new Error(nextRes.error.message)
    return { rank: (countRes.count ?? 0) + 1, nextScore: nextRes.data?.[0]?.score ?? null }
  }

  const higher = localRows(period).filter((r) => r.score > score)
  return {
    rank: higher.length + 1,
    nextScore: higher.length ? Math.min(...higher.map((r) => r.score)) : null,
  }
}
