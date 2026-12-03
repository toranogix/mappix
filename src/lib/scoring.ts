
export const FAST_ANSWER_MS = 3_000
export const FAST_BONUS = 50

export function comboMultiplier(streak: number): number {
  if (streak >= 8) return 3
  if (streak >= 5) return 2.5
  if (streak >= 3) return 2
  if (streak >= 2) return 1.5
  return 1
}

export const HINT_FACTORS = [1, 0.75, 0.5, 0.25]
export const MAX_HINTS = HINT_FACTORS.length - 1

export function scoreForAnswer(elapsedMs: number, streak = 1, hints = 0): {
  points: number
  multiplier: number
  fast: boolean
} {
  const base = 100
  const speed = Math.max(0, 50 - Math.floor(elapsedMs / 200))
  const fast = elapsedMs < FAST_ANSWER_MS
  const multiplier = comboMultiplier(streak)
  const factor = HINT_FACTORS[Math.min(hints, MAX_HINTS)]
  const points = Math.round((base + speed + (fast ? FAST_BONUS : 0)) * multiplier * factor)
  return { points, multiplier, fast }
}

export const GAME_DURATION_MS = 60_000
