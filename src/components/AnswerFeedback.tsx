import { countryName } from '../data/countryNamesEn'
import { useLocale } from '../lib/LocaleContext'
import type { WorldMapData } from '../lib/worldMap'
import WorldMap from './WorldMap'

export type Feedback = {
  id: number
  kind: 'correct' | 'wrong' | 'skip'
  points: number
  multiplier: number
  fast: boolean
  countryId: string
  countryName: string
  isNew: boolean
}

type Props = {
  feedback: Feedback | null
  worldMap: WorldMapData | null
}

export default function AnswerFeedback({ feedback, worldMap }: Props) {
  const { locale, t } = useLocale()
  if (!feedback) return null
  const copy = t.game
  const name = countryName(feedback.countryId, locale, feedback.countryName)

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
            {name}
            {feedback.multiplier > 1 && (
              <span className="answer-feedback__tag">x{feedback.multiplier}</span>
            )}
            {feedback.fast && <span className="answer-feedback__tag">⚡ {copy.fast}</span>}
            {feedback.isNew && <span className="answer-feedback__tag">★ {copy.newCountry}</span>}
          </span>
        </>
      ) : (
        <span className="answer-feedback__label">
          {feedback.kind === 'wrong' ? copy.wrong : copy.skippedWas}{' '}
          <strong>{name}</strong>
        </span>
      )}
      {worldMap && (
        <WorldMap
          data={worldMap}
          highlight={feedback.countryId}
          label={name}
          className="world-map--locator"
        />
      )}
    </div>
  )
}
