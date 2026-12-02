// Every "Month D, YYYY" date in a quote, as an ISO date. The City writes months in full or
// abbreviated with a period ("Dec. 26, 2026", "Sept. 3"); other abbreviations are not months.
// A date without a year, such as "Jan. 9", is not read.
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const pattern = new RegExp(`\\b(${months.join('|')}|[A-Z][a-z]{2,3}\\.) (\\d{1,2}), (\\d{4})\\b`, 'g')
const monthIndex = (word: string) => months.findIndex((month) =>
  month === word || (word.endsWith('.') && month.startsWith(word.slice(0, -1))))

export function quotedDates(text: string): Array<{ text: string; iso: string }> {
  return [...text.matchAll(pattern)].flatMap((match) => {
    const [, month = '', day = '', year = ''] = match
    const index = monthIndex(month)
    return index === -1 ? [] : [{ text: match[0], iso: `${year}-${String(index + 1).padStart(2, '0')}-${day.padStart(2, '0')}` }]
  })
}

// The ISO date of an instant in Long Beach, the time zone the app shows dates in.
export function pacificDate(instant: Date): string {
  return instant.toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' })
}
