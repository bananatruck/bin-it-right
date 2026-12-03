import { Check, Copy, Mail, Phone } from 'lucide-react'
import { useRef, useState } from 'react'
import { dataset } from '@/data'
import type { Destination, Rule } from '@/data/schema'
import type { Explanation, SearchResult } from '@/engine'
import { useStrings } from '@/i18n/useLocale'
import BlurText from '@/components/BlurText'
import { CITY_SERVICE_DESTINATIONS, DESTINATION_STYLE, panelClass } from '@/lib/destinationStyle'
import { formatScore } from '@/lib/format'
import { destinationLabel, labelLang, quotesForLocale, ruleLabel, withoutRepeats } from '@/lib/labels'
import { QuoteList } from './QuoteList'
import { useResultId } from './resultIds'

interface ResultViewProps {
  result: SearchResult
  onPick: (term: string) => void
}

export function ResultView({ result, onPick }: ResultViewProps) {
  if (result.kind === 'answer') return <AnswerCard rule={result.rule} destination={result.destination} explanation={result.explanation} />
  if (result.kind === 'suggestions') return <SuggestionsCard result={result} onPick={onPick} />
  return <NoRuleCard explanation={result.explanation} />
}

// The verdict: a full-width panel in the cart's colour, the destination in large type,
// and inside the panel the one City rule that put the item there.
function DestinationSlab({ destination, rule }: { destination: Destination; rule: Rule }) {
  const id = useResultId()
  const { locale, t } = useStrings()
  const style = DESTINATION_STYLE[destination.id]
  const Icon = style.icon
  return (
    <div className={panelClass('slab', style)} style={{ backgroundColor: style.slab, color: style.ink }}>
      <h2 id={id('answer-destination')} className="slab__heading">
        <span className="slab__eyebrow">{t.answerLabel}</span>{' '}
        <span className="slab__title">
          <Icon aria-hidden="true" className="slab__icon" strokeWidth={2.25} />
          <BlurText text={destinationLabel(destination, locale)} lang={labelLang(destination.label, locale)} className="slab__words" />
        </span>
      </h2>
      <h3 id={id('answer-item')} className="slab__reason" lang={labelLang(rule.label, locale)}>
        {ruleLabel(rule, locale)}
      </h3>
    </div>
  )
}

function AnswerCard({ rule, destination, explanation }: { rule: Rule; destination: Destination; explanation: Explanation }) {
  const id = useResultId()
  const { locale, t } = useStrings()
  const evidence = quotesForLocale(rule.evidence, locale)
  const tips = quotesForLocale(rule.tips, locale)
  const action = quotesForLocale(withoutRepeats(destination.action, [...rule.evidence, ...rule.tips]), locale)
  return (
    <article className="result" aria-labelledby={`${id('answer-destination')} ${id('answer-item')}`}>
      <DestinationSlab destination={destination} rule={rule} />
      <div className="result__body">
        <section aria-labelledby={id('answer-quote')}>
          <h4 id={id('answer-quote')} className="result__heading">{t.quoteIntro}</h4>
          {evidence.englishOnly && <p className="note">{t.englishOnlyNote}</p>}
          <QuoteList quotes={evidence.quotes} />
        </section>
        {tips.quotes.length > 0 && (
          <section aria-labelledby={id('answer-tips')}>
            <h4 id={id('answer-tips')} className="result__heading">{t.tipsLabel}</h4>
            <QuoteList quotes={tips.quotes} variant="plain" />
          </section>
        )}
        <section aria-labelledby={id('answer-howto')}>
          <h4 id={id('answer-howto')} className="result__heading">{t.howToLabel}</h4>
          <QuoteList quotes={action.quotes} variant="plain" />
          {destination.links.length > 0 && (
            <ul className="link-row" role="list">
              {destination.links.map((link) => (
                <li key={link.url}>
                  <a className="button button--ghost" href={link.url} target="_blank" rel="noreferrer">
                    {link.label}
                    <span className="sr-only">{t.opensInNewTab}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
        {CITY_SERVICE_DESTINATIONS.has(destination.id) && <HaulerNote />}
        <ExplainPanel explanation={explanation} />
      </div>
    </article>
  )
}

function SuggestionsCard({ result, onPick }: { result: Extract<SearchResult, { kind: 'suggestions' }>; onPick: (term: string) => void }) {
  const id = useResultId()
  const { locale, t } = useStrings()
  return (
    <article className="result result--plain" aria-labelledby={id('suggest-title')}>
      <div className="result__body">
        <h2 id={id('suggest-title')} className="result__item">{t.noExactTitle(result.explanation.query)}</h2>
        <p className="lede">{t.didYouMean}</p>
        <ul className="suggestions" role="list">
          {result.suggestions.map((suggestion) => {
            const style = DESTINATION_STYLE[suggestion.destination.id]
            const Icon = style.icon
            return (
              <li key={suggestion.rule.id}>
                <button type="button" className="suggestion" onClick={() => { onPick(suggestion.term) }}>
                  <span className={panelClass('suggestion__swatch', style)} style={{ backgroundColor: style.slab, color: style.ink }} aria-hidden="true">
                    <Icon className="size-5" />
                  </span>
                  <span className="suggestion__text">
                    <span className="suggestion__term" lang={labelLang(suggestion.rule.label, locale)}>{ruleLabel(suggestion.rule, locale)}</span>
                    <span className="suggestion__dest" lang={labelLang(suggestion.destination.label, locale)}>{destinationLabel(suggestion.destination, locale)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <p className="note">{t.suggestionsNote}</p>
        <ContactBlock query={result.explanation.query} />
        <ExplainPanel explanation={result.explanation} />
      </div>
    </article>
  )
}

function NoRuleCard({ explanation }: { explanation: Explanation }) {
  const id = useResultId()
  const { t } = useStrings()
  const empty = explanation.normalized === ''
  return (
    <article className="result" aria-labelledby={id('none-title')}>
      <div className="slab slab--outlined slab--uncertain">
        <h2 className="slab__title" id={id('none-title')}>{empty ? t.emptyQueryTitle : t.noRuleTitle}</h2>
      </div>
      <div className="result__body">
        {!empty && <p className="lede">{t.noRuleBody(explanation.query)}</p>}
        {!empty && <ContactBlock query={explanation.query} />}
        {!empty && <ExplainPanel explanation={explanation} />}
      </div>
    </article>
  )
}

function HaulerNote() {
  const { t } = useStrings()
  return (
    <aside className="hauler" aria-label={t.haulerLabel}>
      <p>{t.haulerNote}</p>
      <QuoteList quotes={[dataset.scope]} variant="plain" />
    </aside>
  )
}

function ContactBlock({ query }: { query: string }) {
  const id = useResultId()
  const { t } = useStrings()
  // "Copied" shows only while the text on the clipboard is the report on screen, so a language
  // switch or a late clipboard reply cannot confirm a different report. Only the latest copy
  // attempt reports: an older one that settles later cannot replace its success or failure.
  const [copyResult, setCopyResult] = useState<{ kind: 'copied' | 'failed'; text: string } | null>(null)
  const latestCopy = useRef(0)
  const { email, phone } = dataset.contact
  const report = t.gapReport(query)
  const copied = copyResult?.kind === 'copied' && copyResult.text === report
  const failed = copyResult?.kind === 'failed' && copyResult.text === report
  const mailto = `mailto:${email}?subject=${encodeURIComponent(t.gapSubject(query))}&body=${encodeURIComponent(report)}`
  async function copy() {
    const text = report
    const attempt = ++latestCopy.current
    let kind: 'copied' | 'failed' = 'copied'
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      kind = 'failed'
    }
    if (attempt === latestCopy.current) setCopyResult({ kind, text })
  }
  return (
    <section className="contact" aria-labelledby={id('contact-title')}>
      <h3 id={id('contact-title')} className="result__heading">{t.contactTitle}</h3>
      <ul className="link-row" role="list">
        <li>
          <a className="button button--solid" href={mailto}>
            <Mail aria-hidden="true" className="size-5" />
            {t.contactEmail}: {email}
          </a>
        </li>
        <li>
          <a className="button button--ghost" href={`tel:+1${phone.replace(/\D/g, '')}`}>
            <Phone aria-hidden="true" className="size-5" />
            {t.contactPhone}: {phone}
          </a>
        </li>
        <li>
          <button type="button" className="button button--ghost" onClick={() => { void copy() }}>
            {copied ? <Check aria-hidden="true" className="size-5" /> : <Copy aria-hidden="true" className="size-5" />}
            {copied ? t.copied : t.copyGapReport}
          </button>
        </li>
      </ul>
      {failed && (
        <div>
          <p role="alert">{t.copyFailed}</p>
          <label>
            {t.gapReportLabel}
            <textarea className="contact__report" readOnly value={report} rows={6} onFocus={(event) => { event.currentTarget.select() }} />
          </label>
        </div>
      )}
      <QuoteList quotes={dataset.contact.evidence} variant="plain" />
    </section>
  )
}

function ExplainPanel({ explanation }: { explanation: Explanation }) {
  const { t } = useStrings()
  return (
    <details className="explain">
      <summary>{t.explainTitle}</summary>
      <dl className="explain__grid">
        <dt>{t.explainTyped}</dt>
        <dd><code>{explanation.query}</code></dd>
        <dt>{t.explainNormalized}</dt>
        <dd><code>{explanation.normalized || '-'}</code></dd>
        <dt>{t.explainDropped}</dt>
        <dd>{explanation.dropped.length > 0 ? explanation.dropped.join(', ') : '-'}</dd>
        <dt>{t.explainMatch}</dt>
        <dd>{explanation.matchedTerm !== undefined ? t.explainExact(explanation.matchedTerm) : t.explainNoExact}</dd>
        <dt>{t.explainThreshold}</dt>
        <dd>{formatScore(explanation.threshold)}</dd>
      </dl>
      {explanation.candidates.length > 0 && (
        <table className="explain__table">
          <caption>{t.explainCandidates}</caption>
          <thead>
            <tr>
              <th scope="col">{t.explainTerm}</th>
              <th scope="col">{t.explainScore}</th>
            </tr>
          </thead>
          <tbody>
            {explanation.candidates.map((candidate) => (
              <tr key={`${candidate.ruleId}-${candidate.term}`}>
                <td>{candidate.term}</td>
                <td>{formatScore(candidate.score)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </details>
  )
}
