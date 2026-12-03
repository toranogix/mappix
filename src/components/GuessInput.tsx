import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type SubmitEvent } from 'react'
import { suggestCountries } from '../lib/countrySearch'
import { useLocale } from '../lib/LocaleContext'

type Props = {
  value: string
  onChange: (value: string) => void
  onSubmit: (value: string) => void
  onSkip: () => void
  disabled?: boolean
}

export default function GuessInput({ value, onChange, onSubmit, onSkip, disabled }: Props) {
  const { locale, t } = useLocale()
  const inputRef = useRef<HTMLInputElement>(null)
  const [active, setActive] = useState(-1)
  const [closedFor, setClosedFor] = useState<string | null>(null)
  const suggestions = useMemo(
    () => (closedFor === value ? [] : suggestCountries(value, locale)),
    [value, locale, closedFor],
  )
  const activeIndex = active < suggestions.length ? active : -1

  useEffect(() => {
    if (!disabled) inputRef.current?.focus()
  }, [disabled])

  function submit(text: string) {
    if (disabled || !text.trim()) return
    setActive(-1)
    onSubmit(text.trim())
    inputRef.current?.focus()
  }

  function handleSubmit(e: SubmitEvent) {
    e.preventDefault()
    submit(activeIndex >= 0 ? suggestions[activeIndex] : value)
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (suggestions.length === 0) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const n = suggestions.length
      setActive(e.key === 'ArrowDown' ? (activeIndex + 1 >= n ? -1 : activeIndex + 1) : activeIndex - 1 < -1 ? n - 1 : activeIndex - 1)
    } else if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault()
      onChange(suggestions[activeIndex >= 0 ? activeIndex : 0])
      setActive(-1)
    } else if (e.key === 'Escape') {
      setClosedFor(value)
      setActive(-1)
    }
  }

  return (
    <div className="guess-panel">
      <form className="guess-form" onSubmit={handleSubmit}>
        <div className="field guess-field">
          <label htmlFor="guess">{t.game.countryLabel}</label>
          <input
            ref={inputRef}
            id="guess"
            type="text"
            inputMode="text"
            enterKeyHint="go"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            role="combobox"
            aria-expanded={suggestions.length > 0}
            aria-controls="guess-suggestions"
            aria-activedescendant={activeIndex >= 0 ? `guess-suggestion-${activeIndex}` : undefined}
            placeholder={t.game.countryPlaceholder}
            value={value}
            disabled={disabled}
            onKeyDown={handleKey}
            onChange={(e) => {
              setActive(-1)
              setClosedFor(null)
              onChange(e.target.value)
            }}
          />
          {suggestions.length > 0 && (
            <ul id="guess-suggestions" className="guess-suggestions" role="listbox">
              {suggestions.map((s, i) => (
                <li
                  key={s}
                  id={`guess-suggestion-${i}`}
                  role="option"
                  aria-selected={i === activeIndex}
                  className={i === activeIndex ? 'is-active' : ''}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    submit(s)
                  }}
                >
                  {s}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="guess-actions">
          <button type="submit" className="btn btn-primary" disabled={disabled || !value.trim()}>
            {t.game.confirm}
          </button>
          <button type="button" className="btn btn-ghost" disabled={disabled} onClick={onSkip}>
            {t.game.skip}
          </button>
        </div>
      </form>
    </div>
  )
}
