const KEY = 'mappix-discovered'

export function getDiscovered(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, number>
  } catch {
    return {}
  }
}

export function discover(id: string): boolean {
  const found = getDiscovered()
  if (found[id]) return false
  found[id] = Date.now()
  localStorage.setItem(KEY, JSON.stringify(found))
  return true
}
