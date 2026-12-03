import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Flame } from 'lucide-react'
import { useLocale } from '../lib/LocaleContext'
import { getStoredPlayerName, setStoredPlayerName } from '../lib/storage'
import { getDailyRecord, getDayStreak, puzzleNumber, todayKey } from '../lib/daily'

export default function HomePage() {
  const navigate = useNavigate()
  const {locale, t} = useLocale()
  const [name, setName] = useState(() => getStoredPlayerName())
  const [error, setError] = useState('')
  const copy = t.home
  const dailyKey = todayKey()
  const dailyDone = getDailyRecord(dailyKey) != null
  const dayStreak = getDayStreak(dailyKey).count

  useEffect(() => {
    setError('')
  }, [locale])

  function start(e: SubmitEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length < 2) {
      setError(copy.nameError)
      return
    }
    setStoredPlayerName(trimmed)
    navigate('/play')
  }

  return (
    <main className="page home" lang={locale}>
      <div className="home-glow" aria-hidden />

      <h1 className="home-brand">Mappix</h1>
      <p className="home-tagline">{copy.tagline}</p>

      <form className="home-form" onSubmit={start}>
        <div className="field">
          <label htmlFor="player">{copy.nickname}</label>
          <input
            id="player"
            type="text"
            maxLength={20}
            placeholder={copy.placeholder}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError('')
            }}
          />
        </div>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="btn btn-primary home-cta">
          {copy.play}
        </button>
      </form>

      <Link className={`home-daily${dailyDone ? ' is-done' : ''}`} to="/daily">
        <span className="home-daily__title">{t.daily.homeCta(puzzleNumber(dailyKey))}</span>
        <span className="home-daily__meta">
          {dailyDone && <span className="home-daily__done">✓ {t.daily.homeDone}</span>}
          {dayStreak > 0 && <span> {<Flame size={18} aria-hidden />} {dayStreak}</span>}
          <span aria-hidden>→</span>
        </span>
      </Link>

      <Link className="home-leaderboard" to="/classement">
        {copy.leaderboard}
      </Link>
    </main>
  )
}
