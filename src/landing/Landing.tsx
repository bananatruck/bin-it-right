import { ArrowRight, Recycle } from 'lucide-react'
import type { ReactNode } from 'react'
import { ResultView } from '@/components/app/ResultView'
import { ResultIdPrefix } from '@/components/app/resultIds'
import { dataset } from '@/data'
import type { SearchResult } from '@/engine'
import { strings } from '@/i18n/strings'
import { LocaleContext } from '@/i18n/useLocale'
import { DESTINATION_STYLE, panelClass } from '@/lib/destinationStyle'
import { formatFetchedDate } from '@/lib/format'
import { REPO_URL } from '@/lib/labels'
import { rulesSavedAt, termCount } from '@/lib/sample'
import { HeroDemo } from './HeroDemo'
import { ProductFrame } from './ProductFrame'
import { matcher } from './sample'

// Every number, label and answer below is computed from the bundled rules by the app's own matcher,
// so the page cannot say anything the app would not.
const APP_URL = './app/'
const savedOn = formatFetchedDate(rulesSavedAt, 'en')
const spanish = { locale: 'es' as const, setLocale: () => undefined, t: strings.es }

function destinationName(result: SearchResult): string {
  if (result.kind === 'answer') return result.destination.label.en
  if (result.kind === 'suggestions') return 'Asks "Did you mean" first'
  return 'No official rule found in this app'
}

// The "how it works" example: a plural, tidied, then matched exactly.
const howExample = matcher.search('Pizza boxes')

// The worked example: one evening's kitchen clear-out, as the app answers it today.
const scenario = ['pizza box', 'glass jar', 'plastic bag', 'AA batteries'].map((query) => ({ query, result: matcher.search(query) }))

export function Landing() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="landing">
        <SiteHeader />
        <main id="main">
          <Hero />
          <Facts />
          <HowItWorks />
          <Proof />
          <Example />
          <Limits />
          <Band />
        </main>
        <SiteFooter />
      </div>
    </>
  )
}

function SiteHeader() {
  return (
    <header className="site-header">
      <a href="./" className="site-header__mark" aria-label="Bin It Right, home">
        <span className="wordmark__mark" aria-hidden="true"><Recycle className="size-4" /></span>
        <span>Bin It Right</span>
      </a>
      <nav aria-label="On this page" className="site-header__nav">
        <a href="#how">How it works</a>
        <a href="#example">Example</a>
        <a href="#limits">Limits</a>
      </nav>
      <div className="site-header__end">
        <a className="site-header__quiet" href={REPO_URL} target="_blank" rel="noreferrer">
          Source code<span className="sr-only"> (opens in a new tab)</span>
        </a>
        <a className="pill-button pill-button--ink" href={APP_URL}>Open the app</a>
      </div>
    </header>
  )
}

function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero__grid">
        <div className="hero__left">
          <p className="status-pill"><span className="status-pill__dot" aria-hidden="true" />Works offline after one visit, no account</p>
          <h1 id="hero-title" className="hero__title">Know which Long Beach cart it goes in, and why</h1>
        </div>
        <div className="hero__right">
          <p>Type the thing in your hand, or tap a common one, and Bin It Right tells you which cart or drop-off it goes to.</p>
          <p>The why is the City of Long Beach&apos;s own rule, quoted word for word, with the page it came from.</p>
          <a className="pill-button pill-button--accent pill-button--large" href={APP_URL}>
            Open the app <ArrowRight aria-hidden="true" className="size-5" />
          </a>
        </div>
      </div>
      <ul className="tags" role="list" aria-label="What it covers">
        {['Blue recycling cart', 'Green organics cart', 'Trash cart', 'Hazardous waste', 'Batteries and bulbs', "The City's own Spanish"].map((tag) => (
          <li key={tag} className="tag">{tag}</li>
        ))}
      </ul>
      <HeroDemo />
    </section>
  )
}

function Facts() {
  const facts = [
    { value: dataset.rules.length, label: 'official City of Long Beach rules' },
    { value: dataset.sources.length, label: 'City pages saved, each with a SHA-256 hash' },
    { value: termCount, label: 'words and phrases it knows, in English and Spanish' },
    { value: 0, label: 'network requests when you search' },
  ]
  return (
    <section className="section" aria-label="Facts you can check">
      <ul className="facts" role="list">
        {facts.map((fact) => (
          <li key={fact.label} className="fact">
            <span className="fact__value">{fact.value}</span>
            <span className="fact__label">{fact.label}</span>
          </li>
        ))}
      </ul>
      <p className="section__note">Counted from the rules bundled with the app, saved from the City&apos;s pages on {savedOn}, each time the site is built.</p>
    </section>
  )
}

function Swatch({ result }: { result: SearchResult }) {
  if (result.kind !== 'answer') return null
  const style = DESTINATION_STYLE[result.destination.id]
  const Icon = style.icon
  return (
    <span className={panelClass('browse__swatch', style)} style={{ backgroundColor: style.slab, color: style.ink }} aria-hidden="true">
      <Icon className="size-5" />
    </span>
  )
}

function HowItWorks() {
  const typed = howExample.explanation.query
  const tidied = howExample.explanation.normalized
  return (
    <section id="how" className="section" aria-labelledby="how-title">
      <h2 id="how-title" className="section__title">How it works</h2>
      <p className="section__lede">No AI model and no guessing. A written list of words, an exact match, and the City&apos;s own sentence as the answer.</p>
      <div className="diagram">
        <ol className="diagram__flow" role="list">
          <li className="diagram__node">
            <span className="diagram__step">1</span>
            <h3>You type</h3>
            <code>{typed}</code>
          </li>
          <li className="diagram__node">
            <span className="diagram__step">2</span>
            <h3>It tidies the words</h3>
            <p>Lowercase, no accents or filler words, plurals made singular.</p>
            <code>{tidied}</code>
          </li>
          <li className="diagram__node">
            <span className="diagram__step">3</span>
            <h3>It looks for an exact match</h3>
            <p>In a written list of {termCount} words and phrases.</p>
            <code>{howExample.explanation.matchedTerm ?? 'no exact match'}</code>
          </li>
          <li className="diagram__node diagram__node--answer">
            <span className="diagram__step">4</span>
            <h3>You get the City&apos;s rule</h3>
            <p className="diagram__dest"><Swatch result={howExample} />{destinationName(howExample)}</p>
            <p>The quote, the City page and the day it was saved.</p>
          </li>
        </ol>
        <div className="diagram__branches">
          <p className="diagram__branch"><strong>Close, but not exact?</strong> It asks &quot;Did you mean&quot; and lets you pick. A near match is never an answer.</p>
          <p className="diagram__branch"><strong>Nothing close?</strong> It says &quot;No official rule found in this app&quot; and gives you the City&apos;s email and phone.</p>
        </div>
        <p className="diagram__foot">Every quote is checked against its saved City page by a test, word for word. If one does not match, the build fails.</p>
      </div>
    </section>
  )
}

interface ProofProps {
  title: string
  body: string
  query: string
  prefix: string
  summary: string
  lang?: 'es'
  flip?: boolean
}

function ProofBlock({ title, body, query, prefix, summary, lang, flip = false }: ProofProps) {
  const result = matcher.search(query)
  let view: ReactNode = <ResultView result={result} onPick={() => undefined} />
  if (lang === 'es') view = <LocaleContext.Provider value={spanish}>{view}</LocaleContext.Provider>
  return (
    <article className={flip ? 'proof proof--flip' : 'proof'}>
      <div className="proof__text">
        <h3>{title}</h3>
        <p>{body}</p>
        <p className="proof__query">Searched: <code lang={lang}>{query}</code></p>
      </div>
      <ProductFrame summary={summary} className="frame--proof" lang={lang}>
        <ResultIdPrefix.Provider value={prefix}>{view}</ResultIdPrefix.Provider>
      </ProductFrame>
    </article>
  )
}

function Proof() {
  return (
    <section className="section" aria-labelledby="proof-title">
      <h2 id="proof-title" className="section__title">It would rather ask than guess</h2>
      <div className="proofs">
        <ProofBlock
          title="It asks when a word could mean two things"
          body='"Battery" could be an alkaline AA or a lithium-ion pack, and those go to different places. So it shows both and lets you pick.'
          query="battery"
          prefix="proof-battery-"
          summary='The app answering "battery" with "Did you mean": household batteries go to the battery drop-off, lithium batteries to the household hazardous waste drop-off.'
        />
        <ProofBlock
          flip
          title="It says when it does not know"
          body="None of the City rules in the app cover aluminum foil. Instead of guessing, it says so and hands you the City's email, phone and a question ready to send."
          query="aluminum foil"
          prefix="proof-foil-"
          summary='The app answering "aluminum foil" with "No official rule found in this app" and the City of Long Beach email and phone.'
        />
        <ProofBlock
          title="In Spanish, it shows the City's own Spanish"
          body="Where the City publishes a rule in Spanish, that is what you read. Where it does not, it says the rule is English only. City text is never machine-translated."
          query="frasco de vidrio"
          prefix="proof-es-"
          lang="es"
          summary='The app in Spanish answering "frasco de vidrio" with the blue cart, quoting the City of Long Beach Spanish flyer.'
        />
      </div>
    </section>
  )
}

function Example() {
  return (
    <section id="example" className="section" aria-labelledby="example-title">
      <p className="eyebrow-pill">Scenario</p>
      <h2 id="example-title" className="section__title">Collection night, one kitchen</h2>
      <p className="section__lede">
        A Long Beach resident clears the counter after a takeout dinner, with the carts going out in the morning.
        These are the app&apos;s real answers to the four things on the counter.
      </p>
      <ol className="scenario" role="list">
        {scenario.map(({ query, result }) => (
          <li key={query} className="scenario__row">
            <code className="scenario__query">{query}</code>
            <ArrowRight aria-hidden="true" className="scenario__arrow size-5" />
            <span className="scenario__answer">
              <Swatch result={result} />
              <span>
                <strong>{destinationName(result)}</strong>
                <span className="scenario__why">
                  {result.kind === 'answer' && <>City rule: {result.rule.label.en}</>}
                  {result.kind === 'suggestions' && <>Offers: {result.suggestions.map((s) => `${s.rule.label.en} (${s.destination.label.en})`).join('; ')}</>}
                </span>
              </span>
            </span>
          </li>
        ))}
      </ol>
      <p className="section__note">Note the plastic bag: the City of Long Beach&apos;s rule puts plastic bags in the trash cart, not the blue cart.</p>
    </section>
  )
}

function Limits() {
  const limits = [
    `It knows the ${String(dataset.rules.length)} rules it saved from the City's pages. Many specific items, aluminum foil for one, match none of them; it says so and points you to the City, which may have guidance the app does not include.`,
    'The rules are for City-serviced accounts. If a private hauler collects your carts, ask them.',
    `The answers come from a copy of the City's pages saved on ${savedOn} and bundled with the app. A change on the City's site shows up only after the pages are fetched again.`,
    'Dated items, such as hazardous waste event dates and the Treecycling window, are quoted as published and need a refresh after they pass.',
    "The Spanish interface text has not been reviewed by a native speaker. The City's rule text is never translated.",
    'Bin It Right is an independent student project, not a City of Long Beach service.',
  ]
  return (
    <section id="limits" className="section" aria-labelledby="limits-title">
      <h2 id="limits-title" className="section__title">What it does not do</h2>
      <ul className="limits" role="list">
        {limits.map((limit) => <li key={limit}>{limit}</li>)}
      </ul>
    </section>
  )
}

function Band() {
  return (
    <section className="band" aria-labelledby="band-title">
      <h2 id="band-title" className="band__title">Check it before it goes in the cart</h2>
      <a className="pill-button pill-button--ink pill-button--large" href={APP_URL}>
        Open the app <ArrowRight aria-hidden="true" className="size-5" />
      </a>
    </section>
  )
}

function SiteFooter() {
  const links = [
    { href: REPO_URL, label: 'Source code' },
    { href: `${REPO_URL}#how-it-was-built`, label: 'How it was made' },
    { href: `${REPO_URL}/blob/main/LICENSE`, label: 'Licence (MIT)' },
    { href: `${REPO_URL}/blob/main/THIRD_PARTY_NOTICES.md`, label: 'Third-party notices' },
  ]
  return (
    <footer className="site-footer">
      <p className="site-footer__name">Bin It Right</p>
      <ul className="site-footer__links" role="list">
        {links.map((link) => (
          <li key={link.label}>
            <a href={link.href} target="_blank" rel="noreferrer">{link.label}<span className="sr-only"> (opens in a new tab)</span></a>
          </li>
        ))}
      </ul>
      <p className="site-footer__note">
        An independent student project, not a City of Long Beach service. The quoted rule text belongs to the City of Long Beach.
      </p>
    </footer>
  )
}
