/** The "Over it" mark: the slab is the thing you've been putting off, the blade is the leap that clears it. */
export function LeapMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" fill="currentColor" aria-hidden="true">
      <path d="M8 98 Q 44 -6 110 54 L 95 74 Q 52 28 8 98 Z" />
      <path d="M34 106 L 45 82 L 82 82 L 71 106 Z" />
    </svg>
  )
}
