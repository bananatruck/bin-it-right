import { dataset } from '@/data'
import { createMatcher } from './match'
import { normalize } from './normalize'

const matcher = createMatcher(dataset)

describe('searching parts of terms in the real dataset', () => {
  it.each([
    { query: 'battery', ids: ['household-batteries', 'lithium-batteries'] },
    { query: 'glass', ids: ['glass-bottles-jars', 'ceramics-broken-glass', 'large-glass-items'] },
    { query: 'bottle', ids: ['plastic-bottles-jugs-tubs', 'glass-bottles-jars'] },
    { query: 'cup', ids: ['plastic-lined-cups-plates-containers', 'plastic-foam-compostable-foodware'] },
  ])('suggests all relevant rules for $query', ({ query, ids }) => {
    const result = matcher.search(query)
    expect(result.kind).toBe('suggestions')
    if (result.kind !== 'suggestions') throw new Error('Expected suggestions')
    expect(result.suggestions.map(({ rule }) => rule.id)).toEqual(expect.arrayContaining(ids))
    expect(matcher.search(query)).toEqual(result)
    const reversed = createMatcher({ ...dataset, rules: [...dataset.rules].reverse() })
    expect(reversed.search(query)).toEqual(result)
  })

  it('ranks rules that contain the exact word above typo-tolerant matches', () => {
    // "glass" is one letter from "grass"; glass rules must come first.
    const result = matcher.search('glass')
    if (result.kind !== 'suggestions') throw new Error('Expected suggestions')
    const ids = result.suggestions.map(({ rule }) => rule.id)
    const grass = ids.indexOf('grass-clippings')
    for (const id of ['glass-bottles-jars', 'ceramics-broken-glass', 'large-glass-items']) {
      expect(grass === -1 || ids.indexOf(id) < grass, `${id} before grass-clippings in ${ids.join(', ')}`).toBe(true)
    }
  })

  it.each(['glas jar', 'glas', 'glas bottle'])('suggests glass bottles and jars for the typo %j, which singularisation would otherwise break', (query) => {
    const result = matcher.search(query)
    expect(result.kind).toBe('suggestions')
    if (result.kind !== 'suggestions') throw new Error('Expected suggestions')
    expect(result.suggestions.map(({ rule }) => rule.id)).toContain('glass-bottles-jars')
  })

  // Words a resident could mean more than one way must not become a definite answer (round 2 review).
  it.each(['used oil', 'aceite usado', 'dirty paper', 'papel sucio', 'untreated wood', 'foam', 'styrofoam', 'packing peanuts', 'tablet', 'keyboard', 'tree trimmings'])(
    'does not answer the ambiguous word %j outright',
    (query) => {
      expect(matcher.search(query).kind).not.toBe('answer')
    },
  )

  // The City's heading for cooking oil is the bare word "Oil", but motor oil has its own rule and
  // drop-off. The Spanish "aceite" already asks; the English word must ask too.
  it.each(['oil', 'Oil', 'oils'])('asks which oil is meant for %j instead of answering cooking oil', (query) => {
    const result = matcher.search(query)
    expect(result.kind).toBe('suggestions')
    if (result.kind !== 'suggestions') throw new Error('Expected suggestions')
    expect(result.suggestions.map(({ rule }) => rule.id)).toEqual(expect.arrayContaining(['cooking-oil-grease', 'used-motor-oil-filters']))
  })

  // Picking a "Did you mean" choice or a typeahead entry searches for its term. A term that only
  // asks again ("Oil", the City's heading for cooking oil) would send the resident round in a loop.
  it.each(['oil', 'used oil', 'oil filter', 'grease', 'battery', 'glass'])('offers only terms that answer their own rule for %j', (query) => {
    const result = matcher.search(query)
    const offered = [
      ...(result.kind === 'suggestions' ? result.suggestions : []),
      ...matcher.autocomplete(query, 6),
    ]
    expect(offered.length).toBeGreaterThan(0)
    for (const { rule, term } of offered) {
      expect(matcher.search(term), `${JSON.stringify(term)} for ${rule.id}`).toMatchObject({ kind: 'answer', rule: { id: rule.id } })
    }
  })

  // Exhaustive: one full search per rule, so it gets a longer timeout than the default (as in dataset.test.ts).
  it('gives every rule a term that answers it, for the browse list to search', { timeout: 60_000 }, () => {
    for (const rule of dataset.rules) {
      expect(matcher.search(matcher.answerTerm(rule)), rule.id).toMatchObject({ kind: 'answer', rule: { id: rule.id } })
    }
    const cookingOil = dataset.rules.find((rule) => rule.id === 'cooking-oil-grease')
    if (cookingOil === undefined) throw new Error('Missing cooking-oil-grease')
    expect(matcher.answerTerm(cookingOil)).toBe('cooking oil')
  })

  // Spanish nouns that end in a consonant take -es in the plural ("colchón", "colchones"). A resident
  // typing the plural of a listed Spanish term gets that term's answer, as "pilas" does for "pila".
  it.each([
    ['colchones', 'mattresses'], ['sillones', 'furniture'], ['celulares', 'e-waste'], ['panes', 'bread-pasta'],
    ['flores', 'leaves-flowers-twigs-branches'], ['aerosoles', 'spray-paint-aerosols'], ['árboles de navidad', 'holiday-trees'],
    ['televisores', 'computers-monitors-televisions'], ['refrigeradores', 'appliances'], ['limpiadores', 'household-cleaners'],
  ])('answers the Spanish plural %j like its singular', (query, id) => {
    expect(matcher.search(query)).toMatchObject({ kind: 'answer', rule: { id } })
  })

  // Words of listed Spanish terms that end in a consonant and are not nouns a resident would type in
  // the plural: English loanwords (their plural is English), function words, a verb and modifiers.
  const notPluralNouns = new Set(['box', 'spring', 'film', 'thinner', 'con', 'en', 'por', 'y', 'donar', 'navidad', 'jardin', 'construccion', 'motor'])
  it('makes the -es plural of every consonant-final noun in a Spanish term singular again', () => {
    const nouns = new Set(dataset.rules.flatMap((rule) => [...rule.termsEs, ...(rule.label.es === undefined ? [] : [rule.label.es])])
      .flatMap((term) => normalize(term).surfaceTokens).filter((word) => /[^aeious]$/.test(word) && !notPluralNouns.has(word)))
    for (const noun of nouns) expect(normalize(`${noun}es`).normalized, noun).toBe(normalize(noun).normalized)
  })

  it.each(['aluminum foil', 'xyzzy', ''])('returns none for %j', (query) => {
    expect(matcher.search(query).kind).toBe('none')
  })

  it('answers pizza box exactly', () => {
    expect(matcher.search('pizza box')).toMatchObject({ kind: 'answer', rule: { id: 'food-soiled-paper' } })
  })

  it('answers the listed term greasy pizza box exactly', () => {
    expect(matcher.search('greasy pizza box')).toMatchObject({ kind: 'answer', rule: { id: 'food-soiled-paper' } })
  })

  it('suggests food-soiled paper first for an extended pizza box query', () => {
    const result = matcher.search('very greasy pizza box')
    expect(result.kind).toBe('suggestions')
    if (result.kind !== 'suggestions') throw new Error('Expected suggestions')
    expect(result.suggestions[0]?.rule.id).toBe('food-soiled-paper')
  })

  it('naturally suggests battery rules for batery without returning an answer', () => {
    const result = matcher.search('batery')
    expect(result.kind).toBe('suggestions')
    if (result.kind !== 'suggestions') throw new Error('Expected suggestions')
    expect(result.suggestions.map(({ rule }) => rule.id)).toEqual(['household-batteries', 'lithium-batteries'])
  })
})
