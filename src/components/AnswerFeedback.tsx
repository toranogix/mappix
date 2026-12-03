import { useLocale } from '../lib/LocaleContext'

export type Feedback = {
  id: number
  kind: 'correct' | 'wrong' | 'skip'
  points: number
  multiplier: number
  fast: boolean
  countryName: string
}

export default function AnswerFeedback({ feedback }: { feedback: Feedback | null }) {
  const { t } = useLocale()
  if (!feedback) return null
  const copy = t.game

  return (
    <div
      key={feedback.id}
      className={`answer-feedback answer-feedback--${feedback.kind}`}
      role="status"
      aria-live="assertive"
    >
      {feedback.kind === 'correct' ? (
        <>
          <span className="answer-feedback__points">+{feedback.points}</span>
          <span className="answer-feedback__label">
            {feedback.countryName}
            {feedback.multiplier > 1 && (
              <span className="answer-feedback__tag">x{feedback.multiplier}</span>
            )}
            {feedback.fast && <span className="answer-feedback__tag">⚡ {copy.fast}</span>}
          </span>
        </>
      ) : (
        <span className="answer-feedback__label">
          {feedback.kind === 'wrong' ? copy.wrong : copy.skippedWas}{' '}
          <strong>{feedback.countryName}</strong>
        </span>
      )}
    </div>
  )
}
