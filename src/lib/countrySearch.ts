import { COUNTRIES, COUNTRY_BY_ID } from '../data/countries'
import { COUNTRY_NAMES_EN, countryName } from '../data/countryNamesEn'
import type { Locale } from './i18n'
import { normalizeGuess } from './normalize'

export function acceptedNames(id: string): string[] {
  const meta = COUNTRY_BY_ID.get(id)
  if (!meta) return []
  return [meta.name, ...meta.aliases, COUNTRY_NAMES_EN[id] ?? '']
}

export const ALL_NAMES: ReadonlySet<string> = new Set(
  COUNTRIES.flatMap((c) => acceptedNames(c.id)).map(normalizeGuess),
)

const INDEX = COUNTRIES.map((c) => ({
  id: c.id,
  keys: acceptedNames(c.id).filter(Boolean).map(normalizeGuess),
}))

export function suggestCountries(query: string, locale: Locale, limit = 4): string[] {
  const q = normalizeGuess(query)
  if (q.length < 2) return []
  const matches = INDEX.filter(({ keys }) =>
    keys.some((k) => k.startsWith(q) || k.split(' ').some((w) => w.startsWith(q))),
  ).map(({ id }) => countryName(id, locale))
  return [...new Set(matches)].sort((a, b) => a.localeCompare(b, locale)).slice(0, limit)
}
