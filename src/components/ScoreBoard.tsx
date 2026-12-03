import { useLocale } from '../lib/LocaleContext'

type Props = {
  score: number
  found: number
  streak: number
  multiplier: number
}

export default function ScoreBoard({ score, found, streak, multiplier }: Props) {
  const { t } = useLocale()
  const hot = multiplier > 1

  return (
    <div className="scoreboard" aria-live="polite">
      <div className="scoreboard-item">
        <span className="scoreboard-label">{t.game.score}</span>
        <span key={score} className="scoreboard-value scoreboard-value--bump">
          {score}
        </span>
      </div>
      <div className="scoreboard-item">
        <span className="scoreboard-label">{t.game.found}</span>
        <span className="scoreboard-value">{found}</span>
      </div>
      <div className={`scoreboard-item scoreboard-combo${hot ? ' is-hot' : ''}`}>
        <span className="scoreboard-label">{t.game.combo}</span>
        <span key={multiplier} className="scoreboard-value scoreboard-value--bump">
          {hot ? `x${multiplier}` : '—'}
          {streak > 1 && <small className="scoreboard-streak">{streak}</small>}
        </span>
      </div>
    </div>
  )
}
