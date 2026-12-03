import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useLocale } from '../lib/LocaleContext'
import { fetchLeaderboard, isSupabaseConfigured, type Period, type ScoreRow } from '../lib/supabase'

const PERIODS: Period[] = ['day', 'week', 'all']

function parsePeriod(value: string | null): Period {
  return PERIODS.includes(value as Period) ? (value as Period) : 'week'
}

export default function LeaderBoardPage() {
  const { locale, t } = useLocale()
  const copy = t.leaderboard
  const [params, setParams] = useSearchParams()
  const period = parsePeriod(params.get('p'))
  const [data, setData] = useState<{ period: Period; rows: ScoreRow[]; error: string } | null>(null)
  const loading = data?.period !== period
  const rows = loading ? [] : data.rows
  const error = loading ? '' : data.error

  function formatDate(iso: string) {
    try {
      return new Intl.DateTimeFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', {
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(new Date(iso))
    } catch {
      return iso
    }
  }

  useEffect(() => {
    let cancelled = false
    fetchLeaderboard(25, period)
      .then((list) => {
        if (!cancelled) setData({ period, rows: list, error: '' })
      })
      .catch((err: Error) => {
        if (!cancelled) setData({ period, rows: [], error: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [period])

  return (
    <main className="page leaderboard" lang={locale}>
      <header className="leaderboard-header">
        <div>
          <p className="home-kicker">{copy.kicker}</p>
          <h1 className="leaderboard-title">{copy.title}</h1>
        </div>
        <Link className="btn btn-ghost" to="/">
          {copy.home}
        </Link>
      </header>

      <div className="leaderboard-tabs" role="tablist" aria-label={copy.periodsLabel}>
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={p === period}
            className={`leaderboard-tab${p === period ? ' is-active' : ''}`}
            onClick={() => setParams({ p }, { replace: true })}
          >
            {copy.periods[p]}
          </button>
        ))}
      </div>

      {!isSupabaseConfigured && <p className="leaderboard-note">{copy.localNote}</p>}

      {loading && <p className="game-loading">{copy.loading}</p>}
      {error && <p className="form-error">{error}</p>}

      {!loading && !error && rows.length === 0 && (
        <p className="leaderboard-empty">{period === 'all' ? copy.empty : copy.emptyPeriod}</p>
      )}

      {rows.length > 0 && (
        <ol className="leaderboard-list">
          {rows.slice(0, 10).map((row, index) => (
            <li key={row.id} className="leaderboard-row">
              <span className="leaderboard-rank">#{index + 1}</span>
              <div className="leaderboard-player">
                <strong>{row.player_name}</strong>
                <span>{formatDate(row.created_at)}</span>
              </div>
              <div className="leaderboard-scores">
                <strong>{row.score} pts</strong>
                <span>{copy.countries(row.countries_found)}</span>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="result-actions leaderboard-actions">
        <Link className="btn btn-primary" to="/">
          {copy.play}
        </Link>
      </div>
    </main>
  )
}
