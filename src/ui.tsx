import type { ReactNode } from 'react'

export function Arrow() {
  return (
    <span className="arrow" aria-hidden="true">
      →
    </span>
  )
}

export function Hero({ eyebrow, children }: { eyebrow: string; children: ReactNode }) {
  return (
    <div className="hero">
      <p className="wordmark">Leap</p>
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="hero-title">{children}</h1>
      </div>
    </div>
  )
}
