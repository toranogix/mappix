const FLAGS = import.meta.glob<string>('../../node_modules/country-flag-icons/string/3x2/*.js', {
  import: 'default',
})

export async function loadFlag(id: string): Promise<string | null> {
  const load = FLAGS[`../../node_modules/country-flag-icons/string/3x2/${id}.js`]
  if (!load) return null
  const svg = await load()
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
