import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Check, Share2, Flame } from 'lucide-react'
import { useLocale } from '../lib/LocaleContext'
import {
  DAILY_COUNT,
  getDailyRecord,
  getDayStreak,
  msUntilTomorrow,
  puzzleNumber,
  shareText,
  todayKey,
} from '../lib/daily'

const STREAK_ICON = <Flame size={18} aria-hidden />

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':')
}

function legacyCopy(text: string): boolean {
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  area.remove()
  return ok
}

function useCountdown(): number {
  const [left, setLeft] = useState(() => msUntilTomorrow())
  useEffect(() => {
    const id = window.setInterval(() => setLeft(msUntilTomorrow()), 1000)
    return () => window.clearInterval(id)
  }, [])
  return left
}

export default function DailyPage() {
  const { locale, t } = useLocale()
  const copy = t.daily
  const [key] = useState(() => todayKey())
  const record = getDailyRecord(key)
  const streak = getDayStreak(key)
  const number = puzzleNumber(key)
  const countdown = useCountdown()
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'error'>('idle')
  const [manualText, setManualText] = useState('')

  // A new day started while the page was open: reload so the new challenge shows
  useEffect(() => {
    if (countdown <= 0 || todayKey() !== key) window.location.reload()
  }, [countdown, key])

  async function share() {
    if (!record) return
    const url = `${window.location.origin}/daily`
    const text = shareText(record, streak.count, url, copy.pts)
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ text })
        return
      }
      await navigator.clipboard.writeText(text)
      copied()
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return
      if (legacyCopy(text)) {
        copied()
        return
      }
      setManualText(text)
      setShareState('error')
    }

    function copied() {
      setManualText('')
      setShareState('copied')
      window.setTimeout(() => setShareState('idle'), 2000)
    }
  }

  return (
    <main className="page daily" lang={locale}>
      <p className="home-kicker">{copy.kicker(number)}</p>
      <h1 className="daily-title">{record ? copy.doneTitle : copy.title}</h1>

      {streak.count > 0 && (
        <p className="daily-streak">
          <span className="daily-streak__flame" aria-hidden>
            {STREAK_ICON}
          </span>
          {copy.streak(streak.count)}
          {streak.best > streak.count && (
            <span className="daily-streak__best">{copy.bestStreak(streak.best)}</span>
          )}
        </p>
      )}

      {!record && (
        <>
          <ul className="daily-rules">
            <li>{copy.rule1(DAILY_COUNT)}</li>
            <li>{copy.rule2}</li>
            <li>{copy.rule3}</li>
          </ul>
          <Link className="btn btn-primary daily-cta" to="/daily/play">
            {copy.start}
          </Link>
        </>
      )}

      {record && (
        <>
          {!record.finished && <p className="daily-note">{copy.abandoned}</p>}

          <ol className="daily-squares" aria-label={copy.squaresLabel}>
            {record.squares.map((sq, i) => (
              <li
                key={i}
                className={`daily-square daily-square--${sq}`}
                style={{ animationDelay: `${i * 60}ms` }}
                title={copy.square[sq]}
              >
                <span className="visually-hidden">{copy.square[sq]}</span>
              </li>
            ))}
          </ol>

          <div className="daily-stats">
            <div className="result-stat">
              <span className="result-stat-label">{copy.score}</span>
              <span className="result-stat-value">{record.score}</span>
            </div>
            <div className="result-stat">
              <span className="result-stat-label">{copy.found}</span>
              <span className="result-stat-value">
                {record.found}/{record.squares.length}
              </span>
            </div>
            <div className="result-stat">
              <span className="result-stat-label">{copy.bestCombo}</span>
              <span className="result-stat-value">{record.bestStreak}</span>
            </div>
          </div>

          <div className="daily-actions">
            <button type="button" className="btn btn-primary daily-cta" onClick={share}>
              {shareState === 'copied' ? (
                <Check size={18} aria-hidden />
              ) : (
                <Share2 size={18} aria-hidden />
              )}
              {shareState === 'copied' ? copy.copied : copy.share}
            </button>
            {shareState === 'error' && (
              <>
                <p className="daily-manual-hint">{copy.shareManual}</p>
                <textarea
                  className="daily-manual"
                  readOnly
                  rows={4}
                  value={manualText}
                  onFocus={(e) => e.currentTarget.select()}
                />
              </>
            )}
          </div>

          <p className="daily-next">
            {copy.next}{' '}
            <strong className="daily-next__time">{formatCountdown(countdown)}</strong>
          </p>
        </>
      )}

      <div className="daily-links">
        <Link className="btn btn-ghost" to="/">
          {copy.classic}
        </Link>
        <Link className="btn btn-ghost" to="/classement">
          {copy.leaderboard}
        </Link>
      </div>
    </main>
  )
}
