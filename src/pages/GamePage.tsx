import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import CountryMap, { MAP_HEIGHT, MAP_WIDTH } from '../components/CountriesMap'
import GuessInput from '../components/GuessInput'
import HintBar, { type HintKind } from '../components/HintBar'
import ScoreBoard from '../components/ScoreBoard'
import Timer from '../components/Timer'
import AnswerFeedback, { type Feedback } from '../components/AnswerFeedback'
import SoundToggle from '../components/SoundToggle'
import {getFeatureById, loadCountryFeatures, pickRandomCountryId, mapPath, type CountryFeature} from '../lib/geo'
import { useLocale } from '../lib/LocaleContext'
import { comboMultiplier, GAME_DURATION_MS } from '../lib/scoring'
import { getBestScore, getStoredPlayerName, recordBestScore, saveGameResult } from '../lib/storage'
import { gradeAnswer, gradeAnswers, type RoundAnswer } from '../lib/tally'
import { playComboUp, playCorrect, playSkip, playWrong } from '../lib/feedback'
import { discover } from '../lib/collection'
import { modeKey, parseMode, poolFor } from '../lib/modes'
import { loadWorldMap, type WorldMapData } from '../lib/worldMap'
import {
  DAILY_COUNT,
  dailyCountryIds,
  getDailyRecord,
  markDayPlayed,
  puzzleNumber,
  saveDailyRecord,
  todayKey,
  type DailySquare,
} from '../lib/daily'

type Props = {
  mode?: 'classic' | 'daily'
}

export default function GamePage({ mode = 'classic' }: Props) {
  const navigate = useNavigate()
  const { locale, t } = useLocale()
  const playerName = getStoredPlayerName()
  const isDaily = mode === 'daily'
  const [dailyKey] = useState(() => todayKey())
  const [params] = useSearchParams()
  const [gameMode] = useState(() => parseMode(params))
  const [worldMap, setWorldMap] = useState<WorldMapData | null>(null)

  const [features, setFeatures] = useState<CountryFeature[] | null>(null)
  const [loadError, setLoadError] = useState<'empty' | string>('')
  const [currentId, setCurrentId] = useState<string | null>(null)
  const [guess, setGuess] = useState('')
  const [score, setScore] = useState(0)
  const [found, setFound] = useState(0)
  const [streak, setStreak] = useState(0)
  const [multiplier, setMultiplier] = useState(1)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [flash, setFlash] = useState<'success' | 'error' | null>(null)
  const [remainingMs, setRemainingMs] = useState(GAME_DURATION_MS)
  const [started, setStarted] = useState(false)
  const [hints, setHints] = useState(0)

  const roundStartedAt = useRef(0)
  const endedRef = useRef(false)
  const currentIdRef = useRef<string | null>(null)
  const usedRef = useRef<Set<string>>(new Set())
  const answersRef = useRef<RoundAnswer[]>([])
  const guessRef = useRef('')
  const hintsRef = useRef(0)
  const streakRef = useRef(0)
  const scoreRef = useRef(0)
  const foundRef = useRef(0)
  const feedbackIdRef = useRef(0)
  const flashTimerRef = useRef<number | undefined>(undefined)
  const dailyQueueRef = useRef<string[]>([])
  const [dailyIndex, setDailyIndex] = useState(0)

  const pool = useMemo(() => poolFor(gameMode), [gameMode])
  const hintKinds = useMemo<HintKind[]>(
    () => (isDaily || gameMode.region === 'world' ? ['region', 'letter', 'flag'] : ['letter', 'flag']),
    [isDaily, gameMode.region],
  )

  const finishGame = useCallback(() => {
    if (endedRef.current) return
    endedRef.current = true

    const id = currentIdRef.current
    const pending = guessRef.current.trim()
    if (id) {
      const alreadyLogged = answersRef.current.some((a) => a.countryId === id)
      if (!alreadyLogged) {
        answersRef.current.push({
          countryId: id,
          guess: pending || null,
          elapsedMs: performance.now() - roundStartedAt.current,
          hints: hintsRef.current,
        })
      }
    }

    const graded = gradeAnswers(answersRef.current)

    if (isDaily) {
      const squares: DailySquare[] = dailyQueueRef.current.map((countryId) => {
        const d = graded.details.find((x) => x.countryId === countryId)
        if (!d || d.guess == null) return 'skip'
        if (!d.correct) return 'miss'
        return d.hints ? 'hint' : 'hit'
      })
      saveDailyRecord({
        date: dailyKey,
        number: puzzleNumber(dailyKey),
        score: graded.score,
        found: graded.countriesFound,
        bestStreak: graded.bestStreak,
        squares,
        finished: true,
      })
      navigate('/daily', { replace: true })
      return
    }

    const key = modeKey(gameMode)
    const previousBest = getBestScore(playerName, key)
    recordBestScore(playerName, graded.score, key)
    saveGameResult({
      playerName,
      previousBest,
      mode: gameMode,
      score: graded.score,
      countriesFound: graded.countriesFound,
      answered: graded.answered,
      skipped: graded.skipped,
      bestStreak: graded.bestStreak,
      details: graded.details.map((d) => ({
        countryId: d.countryId,
        countryName: d.countryName,
        guess: d.guess,
        correct: d.correct,
        points: d.points,
      })),
    })
    navigate('/result', { replace: true })
  }, [navigate, playerName, isDaily, dailyKey, gameMode])

  const goNext = useCallback(() => {
    const nextId = isDaily
      ? (dailyQueueRef.current[usedRef.current.size] ?? null)
      : pickRandomCountryId(pool, usedRef.current)
    if (!nextId) {
      finishGame()
      return
    }
    usedRef.current.add(nextId)
    setDailyIndex(usedRef.current.size - 1)
    currentIdRef.current = nextId
    setCurrentId(nextId)
    setGuess('')
    guessRef.current = ''
    hintsRef.current = 0
    setHints(0)
    roundStartedAt.current = performance.now()
  }, [pool, finishGame, isDaily])

  const recordAndAdvance = useCallback(
    (guessValue: string | null) => {
      if (endedRef.current) return
      const id = currentIdRef.current
      if (!id) return

      const answer: RoundAnswer = {
        countryId: id,
        guess: guessValue,
        elapsedMs: performance.now() - roundStartedAt.current,
        hints: hintsRef.current,
      }
      answersRef.current.push(answer)

      const graded = gradeAnswer(answer, streakRef.current)
      const kind = graded.correct ? 'correct' : guessValue ? 'wrong' : 'skip'
      const isNew = graded.correct && discover(id)

      streakRef.current = graded.streak
      setStreak(graded.streak)
      setMultiplier(graded.multiplier)

      if (graded.correct) {
        scoreRef.current += graded.points
        foundRef.current += 1
        setScore(scoreRef.current)
        setFound(foundRef.current)
        if (comboMultiplier(graded.streak) > comboMultiplier(graded.streak - 1)) playComboUp()
        else playCorrect(graded.streak)
      } else if (kind === 'wrong') {
        playWrong()
      } else {
        playSkip()
      }

      feedbackIdRef.current += 1
      setFeedback({
        id: feedbackIdRef.current,
        kind,
        points: graded.points,
        multiplier: graded.multiplier,
        fast: graded.fast,
        countryId: id,
        countryName: graded.countryName,
        isNew,
      })
      if (kind !== 'skip') {
        window.clearTimeout(flashTimerRef.current)
        setFlash(kind === 'correct' ? 'success' : 'error')
        flashTimerRef.current = window.setTimeout(() => setFlash(null), 450)
      }

      goNext()
    },
    [goNext],
  )

  useEffect(() => {
    document.body.classList.add('is-playing')
    loadWorldMap().then(setWorldMap, () => undefined)
    return () => document.body.classList.remove('is-playing')
  }, [])

  useEffect(() => {
    let cancelled = false
    loadCountryFeatures()
      .then((list) => {
        if (cancelled) return
        setFeatures(list)

        if (isDaily && dailyQueueRef.current.length === 0) {
          if (getDailyRecord(dailyKey)) {
            navigate('/daily', { replace: true })
            return
          }
          dailyQueueRef.current = dailyCountryIds(
            dailyKey,
            list.map((f) => f.id),
          )
          saveDailyRecord({
            date: dailyKey,
            number: puzzleNumber(dailyKey),
            score: 0,
            found: 0,
            bestStreak: 0,
            squares: dailyQueueRef.current.map(() => 'skip'),
            finished: false,
          })
          markDayPlayed(dailyKey)
        }

        const first = isDaily
          ? (dailyQueueRef.current[0] ?? null)
          : pickRandomCountryId(pool, new Set())
        if (!first || !getFeatureById(list, first)) {
          setLoadError('empty')
          return
        }
        currentIdRef.current = first
        usedRef.current = new Set([first])
        setCurrentId(first)
        roundStartedAt.current = performance.now()
        setStarted(true)
      })
      .catch((err: Error) => {
        if (!cancelled) setLoadError(err.message)
      })
    return () => {
      cancelled = true
    }
  }, [pool, isDaily, dailyKey, navigate])

  useEffect(() => {
    if (!started || endedRef.current) return

    const startedAt = performance.now()
    const id = window.setInterval(() => {
      const left = Math.max(0, GAME_DURATION_MS - (performance.now() - startedAt))
      setRemainingMs(left)
      if (left <= 0) {
        window.clearInterval(id)
        finishGame()
      }
    }, 100)

    return () => window.clearInterval(id)
  }, [started, finishGame])

  function takeHint() {
    if (hintsRef.current >= hintKinds.length || endedRef.current) return
    hintsRef.current += 1
    setHints(hintsRef.current)
  }

  const feature = features && currentId ? getFeatureById(features, currentId) : undefined
  const path = feature ? mapPath(feature, MAP_WIDTH, MAP_HEIGHT) : ''

  return (
    <main className="page game" lang={locale}>
      <header className="game-header">
        <div className="game-header-top">
          <Timer remainingMs={remainingMs} totalMs={GAME_DURATION_MS} />
          <SoundToggle />
        </div>
        <ScoreBoard score={score} found={found} streak={streak} multiplier={multiplier} />
      </header>

      {isDaily && (
        <p className="game-daily-progress">
          {t.daily.progress(puzzleNumber(dailyKey), Math.min(dailyIndex + 1, DAILY_COUNT), DAILY_COUNT)}
        </p>
      )}

      {loadError === 'empty' && <p className="form-error">{t.game.noCountries}</p>}
      {loadError && loadError !== 'empty' && <p className="form-error">{loadError}</p>}

      {!features && !loadError && <p className="game-loading">{t.game.loading}</p>}

      {features && path && (
        <div className="game-stage">
          <div className="map-stage">
            <CountryMap path={path} flash={flash} animateKey={currentId ?? 'x'} />
            <AnswerFeedback feedback={feedback} worldMap={worldMap} />
          </div>
          {currentId && (
            <HintBar
              countryId={currentId}
              hints={hints}
              kinds={hintKinds}
              onHint={takeHint}
              disabled={remainingMs <= 0}
            />
          )}
          <GuessInput
            value={guess}
            onChange={(v) => {
              setGuess(v)
              guessRef.current = v
            }}
            onSubmit={(value) => recordAndAdvance(value)}
            onSkip={() => recordAndAdvance(null)}
            disabled={remainingMs <= 0}
          />
        </div>
      )}
    </main>
  )
}
