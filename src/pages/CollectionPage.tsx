import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import WorldMap, { type CountryState } from '../components/WorldMap'
import { COUNTRIES, COUNTRY_BY_ID } from '../data/countries'
import { COUNTRY_FACTS, COUNTRY_REGION, type Region } from '../data/countryInfo'
import { countryName } from '../data/countryNamesEn'
import { getDiscovered } from '../lib/collection'
import { useLocale } from '../lib/LocaleContext'
import { loadWorldMap, type WorldMapData } from '../lib/worldMap'

const REGION_ORDER: Region[] = ['africa', 'americas', 'asia', 'europe']

export default function CollectionPage() {
  const { locale, t } = useLocale()
  const copy = t.collection
  const [map, setMap] = useState<WorldMapData | null>(null)
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [discovered] = useState(() => getDiscovered())

  useEffect(() => {
    loadWorldMap().then(setMap, () => setFailed(true))
  }, [])

  const found = Object.keys(discovered).filter((id) => COUNTRY_BY_ID.has(id))
  const states: Record<string, CountryState> = Object.fromEntries(
    found.map((id) => [id, 'discovered']),
  )

  const byRegion = REGION_ORDER.map((region) => {
    const ids = COUNTRIES.filter((c) => COUNTRY_REGION[c.id] === region).map((c) => c.id)
    return { region, total: ids.length, found: ids.filter((id) => discovered[id]).length }
  })

  const percent = Math.round((found.length / COUNTRIES.length) * 100)
  const selectedFound = selected ? Boolean(discovered[selected]) : false

  return (
    <main className="page collection" lang={locale}>
      <header className="leaderboard-header collection-header">
        <div>
          <p className="home-kicker">{copy.kicker}</p>
          <h1 className="collection-title">{copy.title}</h1>
        </div>
        <Link className="btn btn-ghost" to="/">
          {copy.home}
        </Link>
      </header>
      <p className="collection-count">
        <strong>{found.length}</strong> / {COUNTRIES.length} {copy.discovered}
        <span className="collection-percent">{percent} %</span>
      </p>
      <div className="collection-bar" aria-hidden>
        <span style={{ width: `${percent}%` }} />
      </div>

      <div className="collection-map">
        {map && (
          <WorldMap
            data={map}
            states={states}
            highlight={selected}
            onSelect={setSelected}
            label={copy.mapLabel}
          />
        )}
        {!map && !failed && <p className="game-loading">{t.game.loading}</p>}
        {failed && <p className="form-error">{copy.mapError}</p>}
      </div>

      <div className="collection-detail" aria-live="polite">
        {!selected && <p className="collection-hint">{copy.hint}</p>}
        {selected && selectedFound && (
          <>
            <strong className="collection-detail__name">{countryName(selected, locale)}</strong>
            <p className="collection-detail__fact">{COUNTRY_FACTS[selected]?.[locale]}</p>
          </>
        )}
        {selected && !selectedFound && (
          <>
            <strong className="collection-detail__name">???</strong>
            <p className="collection-detail__fact">{copy.locked}</p>
          </>
        )}
      </div>

      <ul className="collection-regions">
        {byRegion.map(({ region, total, found: n }) => (
          <li key={region} className="collection-region">
            <span className="collection-region__name">{t.regions[region]}</span>
            <span className="collection-region__count">
              {n}/{total}
            </span>
            <div className="collection-bar collection-bar--small" aria-hidden>
              <span style={{ width: `${(n / total) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>

      <div className="daily-links">
        <Link className="btn btn-primary" to="/">
          {copy.play}
        </Link>
      </div>
    </main>
  )
}
