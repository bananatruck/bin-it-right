import { dataset } from '@/data'

// Facts about the bundled copy of the City's rules, computed from the dataset itself so the landing
// page and the app can never state a number the data does not have.

// Every English and Spanish search term the rules list.
export const termCount = dataset.rules.reduce((total, rule) => total + rule.terms.length + rule.termsEs.length, 0)

// The latest time any City page in the bundle was fetched: the "saved on" date of the sample.
export const rulesSavedAt = dataset.sources.reduce((latest, source) => (source.fetchedAt > latest ? source.fetchedAt : latest), '')
