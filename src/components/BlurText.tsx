// Source: React Bits Blur Text, https://github.com/DavidHDev/react-bits/blob/main/src/ts-tailwind/TextAnimations/BlurText/BlurText.tsx
// License and copyright notice: THIRD_PARTY_NOTICES.md at the repository root.
// Bin It Right: cut down to the default "blur" effect, played once when mounted, word by word.
// As in the original, the whole text is one screen-reader span and the animated words are hidden from assistive tech.
// A single word animates its own element instead, so the text is never in the page twice.
// Under prefers-reduced-motion the words are shown at once.
import { Fragment } from 'react'
import { motion, useReducedMotion, type Easing, type Transition } from 'motion/react'

interface BlurTextProps {
  text: string
  className?: string
  lang?: string
  // Milliseconds between the start of one word and the next.
  delay?: number
  // Seconds for one word to settle.
  stepDuration?: number
  blur?: number
  distance?: number
}

const EASE_OUT: Easing = [0.33, 1, 0.68, 1]

export default function BlurText({ text, className = '', lang, delay = 90, stepDuration = 0.35, blur = 10, distance = 18 }: BlurTextProps) {
  const reduceMotion = useReducedMotion() === true
  const words = text.split(' ')
  const from = { filter: `blur(${blur}px)`, opacity: 0, y: -distance }
  const rest = { filter: 'blur(0px)', opacity: 1, y: 0 }
  const transition = (index: number): Transition => ({
    duration: stepDuration,
    delay: (index * delay) / 1000,
    ease: EASE_OUT,
    y: { type: 'spring', visualDuration: stepDuration * 0.5, bounce: 0.35, delay: (index * delay) / 1000 },
  })
  const wordProps = (index: number) => ({
    initial: reduceMotion ? false : from,
    animate: rest,
    transition: reduceMotion ? { duration: 0 } : transition(index),
  })
  if (words.length === 1) {
    return <motion.span className={`blur-text blur-text__word ${className}`} lang={lang} {...wordProps(0)}>{text}</motion.span>
  }
  return (
    <span className={`blur-text ${className}`} lang={lang}>
      <span className="sr-only" lang={lang}>{text}</span>
      {words.map((word, index) => (
        <Fragment key={`${index}-${word}`}>
          <motion.span aria-hidden="true" className="blur-text__word" {...wordProps(index)}>{word}</motion.span>
          {index < words.length - 1 ? <span aria-hidden="true"> </span> : null}
        </Fragment>
      ))}
    </span>
  )
}
