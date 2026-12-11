/** The "Step up" mark: two blocks, the second a level higher, like a ladder rung. Each dare is one step up. */
export function LeapMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="14 14 92 92" aria-hidden="true">
      <rect x="14" y="62" width="44" height="44" rx="11" fill="currentColor" />
      <rect x="62" y="14" width="44" height="44" rx="11" fill="var(--lime, #E4F222)" />
    </svg>
  )
}
