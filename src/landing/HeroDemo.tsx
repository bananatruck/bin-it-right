import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { ResultView } from '@/components/app/ResultView'
import { ResultIdPrefix } from '@/components/app/resultIds'
import { strings } from '@/i18n/strings'
import { ProductFrame } from './ProductFrame'
import { matcher } from './sample'

// The hero's one moment of motion: the app's own search field, typeahead and answer, driven by the
// same matcher on the bundled rules, typing the pizza box sample over and over. It pauses on request
// and is a still of the answered sample when the device asks for reduced motion.
const DEMO_QUERY = 'pizza box'
const t = strings.en
const answer = matcher.search(DEMO_QUERY)

// Milliseconds: a pause on the empty field, one step per letter, a beat before Enter, and how long the answer stays.
const EMPTY_MS = 1000
const LETTER_MS = 120
const ENTER_MS = 700
const ANSWER_MS = 7500

interface Frame {
  chars: number
  answered: boolean
}
const STILL: Frame = { chars: DEMO_QUERY.length, answered: true }

function summary(): string {
  if (answer.kind !== 'answer') return `Walkthrough of the app searching for "${DEMO_QUERY}".`
  return `Walkthrough of the app: "${DEMO_QUERY}" is typed into the search and answered "${answer.destination.label.en}", with the City rule "${answer.rule.label.en}" and the City page it is quoted from.`
}

export function HeroDemo() {
  const reduceMotion = useReducedMotion() === true
  const [paused, setPaused] = useState(false)
  const [frame, setFrame] = useState<Frame>({ chars: 0, answered: false })
  // Each new answer remounts the result, so its words play their reveal again.
  const [run, setRun] = useState(0)

  useEffect(() => {
    if (reduceMotion || paused) return
    let delay: number
    let next: () => void
    if (!frame.answered && frame.chars < DEMO_QUERY.length) {
      delay = frame.chars === 0 ? EMPTY_MS : LETTER_MS
      next = () => { setFrame({ chars: frame.chars + 1, answered: false }) }
    } else if (!frame.answered) {
      delay = ENTER_MS
      next = () => { setFrame(STILL); setRun((count) => count + 1) }
    } else {
      delay = ANSWER_MS
      next = () => { setFrame({ chars: 0, answered: false }) }
    }
    const timer = window.setTimeout(next, delay)
    return () => { window.clearTimeout(timer) }
  }, [frame, paused, reduceMotion])

  const shown = reduceMotion ? STILL : frame
  const typed = shown.answered ? '' : DEMO_QUERY.slice(0, shown.chars)
  const typeahead = typed.length >= 2 ? matcher.autocomplete(typed, 4) : []

  return (
    <div className="painted" data-testid="hero-product">
      <PaintFilter />
      {!reduceMotion && (
        <button
          type="button"
          className="painted__pause"
          aria-pressed={paused}
          onClick={() => { setPaused((value) => !value) }}
        >
          {paused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
          {paused ? 'Play the walkthrough' : 'Pause the walkthrough'}
        </button>
      )}
      <ProductFrame summary={summary()} className="frame--hero">
        <div className="demo" data-state={shown.answered ? 'answered' : 'typing'} data-still={reduceMotion ? 'true' : undefined}>
          <div className="demo__ask">
            <p className="field-label">{t.searchLabel}</p>
            <div className="demo__field">
              <span className={typed === '' && !shown.answered ? 'demo__placeholder' : 'demo__typed'}>
                {shown.answered ? DEMO_QUERY : typed === '' ? t.searchPlaceholders[0] : typed}
                {!shown.answered && typed !== '' && <span className="demo__caret" aria-hidden="true" />}
              </span>
              <span className="demo__submit">{t.searchSubmit}</span>
            </div>
            {typeahead.length > 0 && (
              <ul className="typeahead" role="list">
                {typeahead.map((entry) => <li key={entry.rule.id}><span className="demo__suggest">{entry.term}</span></li>)}
              </ul>
            )}
            <p className="field-label demo__picks-label">{t.quickPicksLabel}</p>
            <ul className="chips demo__picks" role="list">
              {t.quickPicks.slice(0, 4).map((pick) => <li key={pick}><span className="chip demo__chip">{pick}</span></li>)}
            </ul>
          </div>
          <div className="demo__answer">
            {shown.answered ? (
              <ResultIdPrefix.Provider value="hero-">
                <ResultView key={run} result={answer} onPick={() => undefined} />
              </ResultIdPrefix.Provider>
            ) : (
              <p className="demo__waiting">{t.answerLabel}</p>
            )}
          </div>
        </div>
      </ProductFrame>
    </div>
  )
}

// An original painted texture in the site's green: soft gradients pushed around by fractal noise.
// It is drawn once and never moves.
function PaintFilter() {
  return (
    <svg className="painted__texture" aria-hidden="true" focusable="false" preserveAspectRatio="none" viewBox="0 0 1200 800">
      <defs>
        <filter id="paint-brush" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0035 0.018" numOctaves="3" seed="11" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="140" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <linearGradient id="paint-base" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8fe3b4" />
          <stop offset="0.45" stopColor="#2fbf71" />
          <stop offset="1" stopColor="#1f9a5c" />
        </linearGradient>
      </defs>
      <rect width="1200" height="800" fill="url(#paint-base)" />
      <g filter="url(#paint-brush)" opacity="0.9">
        <path d="M-50 120 C 250 60, 520 200, 1250 90 L 1250 170 C 700 260, 300 150, -50 220 Z" fill="#c9f3db" opacity="0.55" />
        <path d="M-50 330 C 300 260, 650 420, 1250 300 L 1250 360 C 760 470, 280 330, -50 400 Z" fill="#e6fbef" opacity="0.4" />
        <path d="M-50 520 C 350 470, 700 600, 1250 500 L 1250 600 C 800 690, 300 560, -50 640 Z" fill="#17844b" opacity="0.45" />
        <path d="M-50 700 C 400 650, 800 760, 1250 680 L 1250 820 L -50 820 Z" fill="#a7ecc5" opacity="0.5" />
        <ellipse cx="980" cy="160" rx="260" ry="120" fill="#f1fff6" opacity="0.35" />
        <ellipse cx="220" cy="560" rx="300" ry="140" fill="#24b066" opacity="0.5" />
      </g>
    </svg>
  )
}
