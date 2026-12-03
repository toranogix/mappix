import type { WorldMapData } from '../lib/worldMap'

export type CountryState = 'found' | 'missed' | 'discovered'

type Props = {
  data: WorldMapData
  states?: Record<string, CountryState>
  highlight?: string | null
  onSelect?: (id: string) => void
  label: string
  className?: string
}

export default function WorldMap({ data, states = {}, highlight, onSelect, label, className = '' }: Props) {
  const marker = highlight ? data.countries[highlight] : undefined

  return (
    <svg
      className={`world-map ${className}`}
      viewBox={`0 0 ${data.width} ${data.height}`}
      role="img"
      aria-label={label}
    >
      <path className="world-map__base" d={data.base} />
      {Object.entries(data.countries).map(([id, { d }]) => (
        <path
          key={id}
          d={d}
          className={[
            'world-map__country',
            states[id] ? `is-${states[id]}` : '',
            id === highlight ? 'is-highlight' : '',
            onSelect ? 'is-clickable' : '',
          ].join(' ')}
          onClick={onSelect ? () => onSelect(id) : undefined}
        />
      ))}
      {marker && (
        <circle className="world-map__marker" cx={marker.c[0]} cy={marker.c[1]} r={22} />
      )}
    </svg>
  )
}
