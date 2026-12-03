import { useEffect, useState } from 'react'
import { Lightbulb } from 'lucide-react'
import { COUNTRY_REGION } from '../data/countryInfo'
import { countryName } from '../data/countryNamesEn'
import { loadFlag } from '../lib/flags'
import { useLocale } from '../lib/LocaleContext'
import { HINT_FACTORS } from '../lib/scoring'

export type HintKind = 'region' | 'letter' | 'flag'

type Props = {
  countryId: string
  hints: number
  kinds: HintKind[]
  onHint: () => void
  disabled?: boolean
}

export default function HintBar({ countryId, hints, kinds, onHint, disabled }: Props) {
  const { locale, t } = useLocale()
  const copy = t.game
  const [flag, setFlag] = useState<{ id: string; src: string | null } | null>(null)

  const shown = kinds.slice(0, hints)
  const wantsFlag = shown.includes('flag')

  useEffect(() => {
    if (!wantsFlag) return
    let cancelled = false
    loadFlag(countryId).then(
      (src) => !cancelled && setFlag({ id: countryId, src }),
      () => !cancelled && setFlag({ id: countryId, src: null }),
    )
    return () => {
      cancelled = true
    }
  }, [countryId, wantsFlag])

  const region = COUNTRY_REGION[countryId]
  const name = countryName(countryId, locale)
  const nextCost = hints < kinds.length ? Math.round((1 - HINT_FACTORS[hints + 1]) * 100) : null
  const flagSrc = flag?.id === countryId ? flag.src : undefined

  return (
    <div className="hint-bar">
      {nextCost != null && (
        <button type="button" className="btn btn-ghost hint-bar__btn" onClick={onHint} disabled={disabled}>
          <Lightbulb size={18} aria-hidden />
          {copy.hint}
          <span className="hint-bar__cost">−{nextCost} %</span>
        </button>
      )}
      {hints > 0 && (
        <ul className="hint-bar__list" aria-live="polite">
          {shown.map((kind) => (
            <li key={kind} className={`hint-chip hint-chip--${kind}`}>
              {kind === 'region' && region && t.regions[region]}
              {kind === 'letter' && copy.firstLetter(name.charAt(0).toUpperCase())}
              {kind === 'flag' &&
                (flagSrc ? <img src={flagSrc} alt={copy.flagAlt} /> : flagSrc === null ? '—' : '…')}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
