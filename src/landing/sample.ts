import { dataset } from '@/data'
import { createMatcher } from '@/engine'
import { formatFetchedDate } from '@/lib/format'
import { rulesSavedAt } from '@/lib/sample'

// The disclosure that goes with every view of the product on the landing page: whose rules they are,
// and that they are a bundled sample saved on a given day, not a live connection to the City.
export const sampleBadge = 'Long Beach rules, bundled sample'
export const sampleLine = `${String(dataset.rules.length)} City of Long Beach rules saved ${formatFetchedDate(rulesSavedAt, 'en')}`

// The same matcher the app uses, on the same bundled rules.
export const matcher = createMatcher(dataset)
