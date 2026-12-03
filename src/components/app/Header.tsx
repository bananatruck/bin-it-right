import { Recycle } from 'lucide-react'
import { dataset } from '@/data'
import { formatFetchedDate } from '@/lib/format'
import { rulesSavedAt } from '@/lib/sample'
import type { Locale } from '@/i18n/strings'
import { useStrings } from '@/i18n/useLocale'

const LOCALES: Array<{ id: Locale; label: string; name: string }> = [
  { id: 'en', label: 'EN', name: 'English' },
  { id: 'es', label: 'ES', name: 'Español' },
]

export function Header() {
  const { locale, setLocale, t } = useStrings()
  return (
    <header className="topbar">
      <a href="../" className="wordmark" aria-label={t.appName}>
        <span className="wordmark__mark" aria-hidden="true"><Recycle className="size-5" /></span>
        <span>{t.appName}</span>
      </a>
      <p className="city-line">
        {t.cityChip}.{' '}
        <span className="city-line__sample">{t.sampleNote(dataset.rules.length, formatFetchedDate(rulesSavedAt, locale))}</span>
      </p>
      <div className="lang-toggle" role="group" aria-label={t.languageLabel}>
        {LOCALES.map((entry) => (
          <button
            key={entry.id}
            type="button"
            lang={entry.id}
            aria-pressed={locale === entry.id}
            aria-label={entry.name}
            onClick={() => { setLocale(entry.id) }}
          >
            {entry.label}
          </button>
        ))}
      </div>
    </header>
  )
}
