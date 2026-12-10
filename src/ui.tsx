import type { ReactNode } from 'react'

export function Arrow() {
  return (
    <span className="arrow" aria-hidden="true">
      →
    </span>
  )
}

/** The "Over it" mark: the slab is the thing you've been putting off, the blade is the leap that clears it. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="8 32 102 74" fill="currentColor" aria-hidden="true">
      <path d="M8 98 Q 44 -6 110 54 L 95 74 Q 52 28 8 98 Z" />
      <path d="M34 106 L 45 82 L 82 82 L 71 106 Z" />
    </svg>
  )
}

export function Hero({ eyebrow, children }: { eyebrow?: string; children: ReactNode }) {
  return (
    <div className="hero">
      <p className="wordmark">
        <Mark className="wordmark-mark" />
        Leap
      </p>
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="hero-title">{children}</h1>
      </div>
    </div>
  )
}
