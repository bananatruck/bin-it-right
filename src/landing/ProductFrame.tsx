import type { ReactNode } from 'react'
import { Recycle } from 'lucide-react'
import { sampleBadge, sampleLine } from './sample'

interface ProductFrameProps {
  children: ReactNode
  // What the window shows, for screen readers: the window itself is a picture of the app at work.
  summary: string
  className?: string
  lang?: string | undefined
}

// A window frame around a live piece of the app. The content is real (the app's own components and
// matcher on the bundled rules) but inert: it is there to be seen, and the app is one link away.
export function ProductFrame({ children, summary, className = '', lang }: ProductFrameProps) {
  return (
    <figure className={`frame ${className}`}>
      <div className="frame__bar">
        <span className="frame__name">
          <span className="frame__mark" aria-hidden="true"><Recycle className="size-3.5" /></span>
          Bin It Right
        </span>
        <span className="frame__sample">
          <span className="frame__badge">{sampleBadge}</span>
          <span className="frame__line">{sampleLine}</span>
        </span>
      </div>
      <figcaption className="sr-only">{summary}</figcaption>
      <div className="frame__body" inert lang={lang}>
        {children}
      </div>
    </figure>
  )
}
