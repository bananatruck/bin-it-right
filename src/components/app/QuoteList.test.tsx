import { render, screen } from '@testing-library/react'
import { LocaleProvider } from '@/i18n/LocaleProvider'
import { QuoteList } from './QuoteList'

// The City's "Upcoming Dates" lists are quoted word for word, so a quote can still call a date
// upcoming after it has passed. The app keeps the quote and says under it that a date has passed.
const quotes = [{ sourceId: 'lb-hazardous-waste-101', lang: 'en' as const, text: 'Upcoming Dates: December 12, 2026 January 9, 2027' }]
const note = 'A date in this quote has passed. Check the City page for current dates.'

function renderAt(iso: string, shown = quotes) {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(iso))
  window.localStorage.clear()
  render(
    <LocaleProvider>
      <QuoteList quotes={shown} />
    </LocaleProvider>,
  )
}

describe('QuoteList dates', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('says nothing while every quoted date is today or later in Long Beach', () => {
    // 11:30 pm on December 12 in Long Beach is already December 13 in UTC.
    renderAt('2026-12-13T07:30:00Z')
    expect(screen.getByText(/December 12, 2026/)).toBeInTheDocument()
    expect(screen.queryByText(note)).toBeNull()
  })

  it('keeps the quote and notes that a date in it has passed', () => {
    renderAt('2026-12-21T05:00:00Z')
    expect(screen.getByText(/December 12, 2026/)).toBeInTheDocument()
    expect(screen.getByText(note)).toBeInTheDocument()
  })

  // A drop-off period is still running between its first and last day, so its start date having
  // passed is not a stale date.
  const period = [{ sourceId: 'lb-treecycling', lang: 'en' as const, text: 'Dec. 26, 2026 – Jan. 8, 2027' }]

  it('says nothing while a quoted period is still running', () => {
    renderAt('2027-01-02T20:00:00Z', period)
    expect(screen.getByText(/Dec\. 26, 2026/)).toBeInTheDocument()
    expect(screen.queryByText(note)).toBeNull()
  })

  it('notes a quoted period once its last day has passed', () => {
    renderAt('2027-01-09T20:00:00Z', period)
    expect(screen.getByText(note)).toBeInTheDocument()
  })
})
