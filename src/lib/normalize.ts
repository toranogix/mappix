export function normalizeGuess(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = row
  }
  return prev[b.length]
}

function allowedTypos(name: string): number {
  if (name.length >= 9) return 2
  if (name.length >= 5) return 1
  return 0
}

export function matchesCountry(
  guess: string,
  names: string[],
  otherNames: ReadonlySet<string> = new Set(),
): boolean {
  const normalized = normalizeGuess(guess)
  if (!normalized) return false
  const candidates = names.filter(Boolean).map(normalizeGuess)
  if (candidates.includes(normalized)) return true
  if (otherNames.has(normalized)) return false
  return candidates.some((c) => distance(normalized, c) <= allowedTypos(c))
}
