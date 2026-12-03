import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { RotateCcw } from 'lucide-react'
import { useLocale } from '../lib/LocaleContext'
import { loadGameResult } from '../lib/storage'
import { fetchStanding, isSupabaseConfigured, submitScore, type Standing } from '../lib/supabase'

const SUBMITTED_KEY = 'mappix-result-submitted'

type Standings = { all: Standing; day: Standing }

export default function ResultPage() {
  const navigate = useNavigate()
  const { locale, t } = useLocale()
  const copy = t.result
  const [result] = useState(() => loadGameResult())
  const [submitState, setSubmitState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [standings, setStandings] = useState<Standings | null>(null)

  useEffect(() => {
    if (!result) return
    let cancelled = false
    const fingerprint = String(result.playedAt)

    async function run() {
      if (sessionStorage.getItem(SUBMITTED_KEY) !== fingerprint) {
        setSubmitState('saving')
        const { ok, error } = await submitScore({
          playerName: result!.playerName,
          score: result!.score,
          countriesFound: result!.countriesFound,
        })
        if (cancelled) return
        if (!ok) {
          setSubmitState('error')
          setErrorMsg(error ?? copy.unknownError)
          return
        }
        sessionStorage.setItem(SUBMITTED_KEY, fingerprint)
      }
      setSubmitState('saved')

      const [all, day] = await Promise.all([
        fetchStanding(result!.score, 'all'),
        fetchStanding(result!.score, 'day'),
      ])
      if (!cancelled) setStandings({ all, day })
    }

    run().catch((err: Error) => {
      if (cancelled) return
      setSubmitState((s) => (s === 'saving' ? 'error' : s))
      setErrorMsg(err.message)
    })

    return () => {
      cancelled = true
    }
  }, [result, copy.unknownError])

  if (!result) {
    return <Navigate to="/" replace />
  }

  const best = result.previousBest ?? null
  const isRecord = result.score > 0 && (best == null || result.score > best)
  const tiedRecord = best != null && result.score > 0 && result.score === best

  function replay() {
    sessionStorage.removeItem(SUBMITTED_KEY)
    navigate('/play')
  }

  function standingLine(label: string, s: Standing) {
    return (
      <li className="result-standing">
        <span className="result-standing__label">{label}</span>
        <span className="result-standing__rank">{copy.rank(s.rank)}</span>
        <span className="result-standing__gap">
          {s.rank === 1 || s.nextScore == null
            ? copy.top
            : copy.gap(s.nextScore - result!.score, s.rank - 1)}
        </span>
      </li>
    )
  }

  return (
    <main className="page result" lang={locale}>
      <p className="result-kicker">{copy.kicker}</p>
      <h1 className="result-title">{copy.title(result.playerName)}</h1>

      <div className={`result-record${isRecord ? ' is-new' : ''}`}>
        {isRecord ? (
          <>
            <span className="result-record__badge">🏆 {copy.newRecord}</span>
            {best != null && best > 0 && (
              <span className="result-record__detail">{copy.beatBy(result.score - best)}</span>
            )}
          </>
        ) : tiedRecord ? (
          <span className="result-record__badge">{copy.tiedRecord}</span>
        ) : best != null ? (
          <span className="result-record__detail">{copy.fromRecord(best - result.score, best)}</span>
        ) : null}
      </div>

      <div className="result-stats">
        <div className="result-stat">
          <span className="result-stat-label">{copy.score}</span>
          <span className="result-stat-value">{result.score}</span>
        </div>
        <div className="result-stat">
          <span className="result-stat-label">{copy.correct}</span>
          <span className="result-stat-value">{result.countriesFound}</span>
        </div>
        <div className="result-stat">
          <span className="result-stat-label">{copy.answeredSkipped}</span>
          <span className="result-stat-value">
            {result.answered}/{result.skipped}
          </span>
        </div>
        <div className="result-stat">
          <span className="result-stat-label">{copy.bestStreak}</span>
          <span className="result-stat-value">{result.bestStreak ?? 0}</span>
        </div>
      </div>

      {standings && (
        <ul className="result-standings">
          {standingLine(copy.today, standings.day)}
          {standingLine(copy.overall, standings.all)}
        </ul>
      )}

      <div className="result-replay">
        <button type="button" className="btn btn-primary result-replay__btn" onClick={replay} autoFocus>
          <RotateCcw size={20} aria-hidden />
          {copy.replay}
        </button>
        <span className="result-replay__hint">{copy.replayHint}</span>
      </div>

      {result.details.length > 0 && (
        <ol className="result-review">
          {result.details.map((d, i) => (
            <li
              key={`${d.countryName}-${i}`}
              className={`result-review-item ${d.correct ? 'is-correct' : 'is-wrong'}`}
            >
              <div className="result-review-main">
                <strong>{d.countryName}</strong>
                <span>
                  {d.guess == null ? copy.skipped : d.correct ? d.guess : `« ${d.guess} »`}
                </span>
              </div>
              <span className="result-review-pts">{d.correct ? `+${d.points}` : '0'}</span>
            </li>
          ))}
        </ol>
      )}

      <p className="result-submit">
        {submitState === 'saving' && copy.saving}
        {submitState === 'saved' &&
          (isSupabaseConfigured ? copy.savedRemote : copy.savedLocal)}
        {submitState === 'error' && copy.saveError(errorMsg)}
      </p>

      <div className="result-actions">
        <Link className="btn btn-ghost" to="/classement?p=day">
          {copy.leaderboard}
        </Link>
        <Link className="btn btn-ghost" to="/">
          {copy.home}
        </Link>
      </div>
    </main>
  )
}
