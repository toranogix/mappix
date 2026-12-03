import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { RotateCcw } from 'lucide-react'
import WorldMap, { type CountryState } from '../components/WorldMap'
import { COUNTRY_FACTS } from '../data/countryInfo'
import { countryName } from '../data/countryNamesEn'
import { useLocale } from '../lib/LocaleContext'
import { DEFAULT_MODE, isRanked, modeKey, modeQuery } from '../lib/modes'
import { loadGameResult, recordBestScore, saveGameResult, setStoredPlayerName } from '../lib/storage'
import { loadWorldMap, type WorldMapData } from '../lib/worldMap'
import { fetchStanding, isSupabaseConfigured, submitScore, type Standing } from '../lib/supabase'

const SUBMITTED_KEY = 'mappix-result-submitted'

type Standings = { all: Standing; day: Standing }

export default function ResultPage() {
  const navigate = useNavigate()
  const { locale, t } = useLocale()
  const copy = t.result
  const [result, setResult] = useState(() => loadGameResult())
  const [nameInput, setNameInput] = useState('')
  const [nameError, setNameError] = useState('')
  const [submitState, setSubmitState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [standings, setStandings] = useState<Standings | null>(null)
  const [worldMap, setWorldMap] = useState<WorldMapData | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const mode = result?.mode ?? DEFAULT_MODE
  const ranked = isRanked(mode)

  useEffect(() => {
    loadWorldMap().then(setWorldMap, () => undefined)
  }, [])

  useEffect(() => {
    if (!result || !ranked || !result.playerName) return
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
  }, [result, ranked, copy.unknownError])

  if (!result) {
    return <Navigate to="/" replace />
  }

  const best = result.previousBest ?? null
  const isRecord = result.score > 0 && (best == null || result.score > best)
  const tiedRecord = best != null && result.score > 0 && result.score === best

  function saveName(e: SubmitEvent) {
    e.preventDefault()
    const name = nameInput.trim().slice(0, 20)
    if (name.length < 2) {
      setNameError(t.home.nameError)
      return
    }
    setStoredPlayerName(name)
    recordBestScore(name, result!.score, modeKey(mode))
    const named = { ...result!, playerName: name }
    saveGameResult(named)
    setResult(named)
  }

  function replay() {
    sessionStorage.removeItem(SUBMITTED_KEY)
    navigate(`/play${modeQuery(mode)}`)
  }

  const mapStates: Record<string, CountryState> = Object.fromEntries(
    result.details
      .filter((d) => d.countryId)
      .map((d) => [d.countryId!, d.correct ? 'found' : 'missed']),
  )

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
      {!ranked && (
        <p className="result-mode">
          {copy.practice(t.regions[mode.region], t.levels[mode.level])}
        </p>
      )}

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

      {ranked && !result.playerName && (
        <form className="result-name" onSubmit={saveName}>
          <div className="field">
            <label htmlFor="result-player">{copy.askName}</label>
            <input
              id="result-player"
              type="text"
              maxLength={20}
              placeholder={t.home.placeholder}
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value)
                setNameError('')
              }}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            {copy.saveScore}
          </button>
          {nameError && <p className="form-error">{nameError}</p>}
        </form>
      )}

      {standings && (
        <ul className="result-standings">
          {standingLine(copy.today, standings.day)}
          {standingLine(copy.overall, standings.all)}
        </ul>
      )}

      <div className="result-replay">
        <button
          type="button"
          className={`btn ${ranked && !result.playerName ? 'btn-ghost' : 'btn-primary'} result-replay__btn`}
          onClick={replay}
          autoFocus={!ranked || Boolean(result.playerName)}
        >
          <RotateCcw size={20} aria-hidden />
          {copy.replay}
        </button>
        {(!ranked || result.playerName) && <span className="result-replay__hint">{copy.replayHint}</span>}
      </div>

      {result.details.length > 0 && (
        <section className="result-journey">
          <h2 className="result-journey__title">{copy.journey}</h2>
          {worldMap && (
            <WorldMap
              data={worldMap}
              states={mapStates}
              highlight={selected}
              onSelect={(id) => (mapStates[id] ? setSelected(id) : undefined)}
              label={copy.journey}
              className="world-map--journey"
            />
          )}
          <ol className="result-review">
            {result.details.map((d, i) => (
              <li
                key={`${d.countryName}-${i}`}
                className={`result-review-item ${d.correct ? 'is-correct' : 'is-wrong'}${
                  d.countryId && d.countryId === selected ? ' is-selected' : ''
                }`}
                onClick={() => d.countryId && setSelected(d.countryId)}
              >
                <div className="result-review-main">
                  <strong>{d.countryId ? countryName(d.countryId, locale, d.countryName) : d.countryName}</strong>
                  <span>
                    {d.guess == null ? copy.skipped : d.correct ? d.guess : `« ${d.guess} »`}
                  </span>
                  {d.countryId && COUNTRY_FACTS[d.countryId] && (
                    <p className="result-review-fact">{COUNTRY_FACTS[d.countryId]![locale]}</p>
                  )}
                </div>
                <span className="result-review-pts">{d.correct ? `+${d.points}` : '0'}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {ranked && (
        <p className="result-submit">
          {submitState === 'saving' && copy.saving}
          {submitState === 'saved' &&
            (isSupabaseConfigured ? copy.savedRemote : copy.savedLocal)}
          {submitState === 'error' && copy.saveError(errorMsg)}
        </p>
      )}

      <div className="result-actions">
        <Link className="btn btn-ghost" to="/collection">
          {copy.collection}
        </Link>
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
