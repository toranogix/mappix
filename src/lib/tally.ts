import { ALL_NAMES, acceptedNames } from './countrySearch'
import { matchesCountry } from './normalize'
import { scoreForAnswer } from './scoring'
import { COUNTRY_BY_ID } from '../data/countries'

export type RoundAnswer = {
  countryId: string
  guess: string | null
  elapsedMs: number
  hints?: number
}

export type GradedAnswer = RoundAnswer & {
  countryName: string
  correct: boolean
  points: number
  multiplier: number
  fast: boolean
  streak: number
}

export function gradeAnswer(a: RoundAnswer, streakBefore: number): GradedAnswer {
  const meta = COUNTRY_BY_ID.get(a.countryId)
  const countryName = meta?.name ?? a.countryId
  const correct =
    a.guess != null && meta != null && matchesCountry(a.guess, acceptedNames(meta.id), ALL_NAMES)
  if (!correct) {
    return { ...a, countryName, correct, points: 0, multiplier: 1, fast: false, streak: 0 }
  }
  const streak = streakBefore + 1
  const { points, multiplier, fast } = scoreForAnswer(a.elapsedMs, streak, a.hints ?? 0)
  return { ...a, countryName, correct, points, multiplier, fast, streak }
}

export function gradeAnswers(answers: RoundAnswer[]): {
  score: number
  countriesFound: number
  answered: number
  skipped: number
  bestStreak: number
  details: GradedAnswer[]
} {
  let streak = 0
  const details = answers.map((a) => {
    const graded = gradeAnswer(a, streak)
    streak = graded.streak
    return graded
  })

  return {
    score: details.reduce((sum, d) => sum + d.points, 0),
    countriesFound: details.filter((d) => d.correct).length,
    answered: details.filter((d) => d.guess != null).length,
    skipped: details.filter((d) => d.guess == null).length,
    bestStreak: details.reduce((m, d) => Math.max(m, d.streak), 0),
    details,
  }
}
