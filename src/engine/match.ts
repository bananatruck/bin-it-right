import type { Dataset, Destination, Rule } from '../data/schema'
import { MAX_SUGGESTIONS, SUGGEST_THRESHOLD } from './lexicon'
import { normalize } from './normalize'
import type { NormalizedText } from './normalize'
import { score } from './similarity'

export interface Candidate {
  term: string
  ruleId: string
  score: number
}

export interface Explanation {
  query: string
  normalized: string
  dropped: string[]
  threshold: number
  matchedTerm?: string
  candidates: Candidate[]
}

export interface Suggestion {
  rule: Rule
  destination: Destination
  term: string
  score: number
}

export type SearchResult =
  | { kind: 'answer'; rule: Rule; destination: Destination; matchedTerm: string; explanation: Explanation }
  | { kind: 'suggestions'; suggestions: Suggestion[]; explanation: Explanation }
  | { kind: 'none'; explanation: Explanation }

interface IndexedTerm {
  term: string
  rule: Rule
  normalized: NormalizedText
}

// UTF-16 lexical ordering avoids host locale differences.
function alphabetical(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function createMatcher(dataset: Dataset) {
  const destinations = new Map(dataset.destinations.map((destination) => [destination.id, destination]))
  function destinationFor(rule: Rule): Destination {
    const destination = destinations.get(rule.destination)
    if (destination === undefined) throw new Error(`Unknown destination "${rule.destination}" for rule "${rule.id}"`)
    return destination
  }

  // Exact answers share a singular key. Fuzzy scores and prefixes retain each folded surface.
  const index = new Map<string, IndexedTerm>()
  const surfaces = new Map<string, IndexedTerm>()
  for (const rule of dataset.rules) {
    destinationFor(rule)
    const terms = [...rule.terms, ...rule.termsEs, rule.label.en]
    if (rule.label.es !== undefined) terms.push(rule.label.es)
    for (const term of terms) {
      const normalized = normalize(term)
      if (!normalized.normalized) continue
      const existing = index.get(normalized.normalized)
      if (existing !== undefined && existing.rule.id !== rule.id) {
        throw new Error(`Term "${normalized.normalized}" selects both "${existing.rule.id}" and "${rule.id}"`)
      }
      const surface = surfaces.get(normalized.surface)
      if (surface === undefined || alphabetical(term, surface.term) < 0) {
        surfaces.set(normalized.surface, { term, rule, normalized })
      }
      if (existing === undefined || alphabetical(term, existing.term) < 0) {
        index.set(normalized.normalized, { term, rule, normalized })
      }
    }
  }

  // A rule's label is the City's heading, not a word chosen as a search term. A heading that is
  // part of another rule's listed term ("Oil" for cooking oil, "motor oil" for used oil) names
  // more than one item, so it asks "Did you mean" instead of answering outright.
  const listed = dataset.rules.flatMap((rule) => [...rule.terms, ...rule.termsEs].map((term) => ({ rule, tokens: normalize(term).tokens })))
  for (const [key, entry] of index) {
    const ownTerms = [...entry.rule.terms, ...entry.rule.termsEs].map((term) => normalize(term).normalized)
    if (ownTerms.includes(key)) continue
    const shared = listed.some(({ rule, tokens }) => rule.id !== entry.rule.id && entry.normalized.tokens.every((token) => tokens.includes(token)))
    if (shared) index.delete(key)
  }
  // Suggestions and typeahead offer a term that the resident then searches for, so they offer only
  // terms that answer their own rule: a heading dropped above would only ask again.
  const offered = [...surfaces.values()].filter((entry) => index.get(entry.normalized.normalized)?.rule.id === entry.rule.id)

  function search(query: string): SearchResult {
    const normalized = normalize(query)
    const explanation: Explanation = {
      query, normalized: normalized.normalized, dropped: normalized.dropped,
      threshold: SUGGEST_THRESHOLD, candidates: [],
    }
    if (!normalized.normalized) return { kind: 'none', explanation }
    const ranked = offered.map((entry) => ({ ...entry, score: score(normalized, entry.normalized) }))
      .sort((a, b) => b.score - a.score || alphabetical(a.term, b.term) || alphabetical(a.rule.id, b.rule.id))
    explanation.candidates = ranked.slice(0, 5).map((entry) => ({
      term: entry.term, ruleId: entry.rule.id, score: Math.round(entry.score * 1000) / 1000,
    }))
    const exact = index.get(normalized.normalized)
    if (exact !== undefined) {
      return {
        kind: 'answer', rule: exact.rule, destination: destinationFor(exact.rule), matchedTerm: exact.term,
        explanation: { ...explanation, matchedTerm: exact.term },
      }
    }
    const seen = new Set<string>()
    const suggestions: Suggestion[] = []
    for (const entry of ranked) {
      if (entry.score < SUGGEST_THRESHOLD || seen.has(entry.rule.id)) continue
      seen.add(entry.rule.id)
      suggestions.push({ rule: entry.rule, destination: destinationFor(entry.rule), term: entry.term, score: entry.score })
      if (suggestions.length === MAX_SUGGESTIONS) break
    }
    return suggestions.length ? { kind: 'suggestions', suggestions, explanation } : { kind: 'none', explanation }
  }

  function autocomplete(prefix: string, limit = 8): Array<{ rule: Rule; term: string }> {
    const query = normalize(prefix)
    const normalized = query.normalized
    if (!normalized || limit < 1 || !Number.isFinite(limit)) return []
    const entries = offered.map((entry) => ({
      ...entry,
      group: entry.normalized.normalized.startsWith(normalized) || entry.normalized.surface.startsWith(query.surface) ? 0 : 1,
    })).filter((entry) => entry.group === 0 || entry.normalized.tokens.some((token) => token.startsWith(normalized))
      || entry.normalized.surfaceTokens.some((token) => token.startsWith(query.surface)))
      .sort((a, b) => a.group - b.group || alphabetical(a.term, b.term) || alphabetical(a.rule.id, b.rule.id))
    const seen = new Set<string>()
    const results: Array<{ rule: Rule; term: string }> = []
    for (const entry of entries) {
      if (seen.has(entry.rule.id)) continue
      seen.add(entry.rule.id)
      results.push({ rule: entry.rule, term: entry.term })
      if (results.length >= Math.floor(limit)) break
    }
    return results
  }

  // The words to search for to show a rule: its English heading when that answers, otherwise its
  // first listed term. A heading such as "Oil" (cooking oil) asks "Did you mean" when searched.
  function answerTerm(rule: Rule): string {
    const heading = index.get(normalize(rule.label.en).normalized)
    if (heading?.rule.id === rule.id) return rule.label.en
    const term = rule.terms.find((entry) => index.get(normalize(entry).normalized)?.rule.id === rule.id)
    if (term === undefined) throw new Error(`No search term answers rule "${rule.id}"`)
    return term
  }

  return { search, autocomplete, answerTerm, destinationFor, rules: dataset.rules, destinations: dataset.destinations }
}

export type Matcher = ReturnType<typeof createMatcher>
