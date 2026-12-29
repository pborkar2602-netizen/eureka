/**
 * Structural precision registration marks & corner brackets
 * inspired by aerospace & defense-tech drafting systems.
 */

export function CrosshairMark({ className = '' }: { className?: string }) {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 11 11"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none text-[var(--text-muted)] ${className}`}
    >
      <path d="M5.5 0V11M0 5.5H11" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export function CornerBrackets({
  color = 'var(--text-secondary)',
  size = 8,
}: {
  color?: string;
  size?: number;
}) {
  const s = `${size}px`;
  return (
    <>
      <span
        aria-hidden="true"
        style={{ width: s, height: s, borderColor: color }}
        className="pointer-events-none absolute -top-px -left-px border-t border-l"
      />
      <span
        aria-hidden="true"
        style={{ width: s, height: s, borderColor: color }}
        className="pointer-events-none absolute -top-px -right-px border-t border-r"
      />
      <span
        aria-hidden="true"
        style={{ width: s, height: s, borderColor: color }}
        className="pointer-events-none absolute -bottom-px -left-px border-b border-l"
      />
      <span
        aria-hidden="true"
        style={{ width: s, height: s, borderColor: color }}
        className="pointer-events-none absolute -bottom-px -right-px border-b border-r"
      />
    </>
  );
}

export function GridRuleRow() {
  return (
    <div className="relative w-full h-px bg-[var(--border-subtle)]" aria-hidden="true">
      <CrosshairMark className="absolute -left-[5.5px] -top-[5px]" />
      <CrosshairMark className="absolute -right-[5.5px] -top-[5px]" />
    </div>
  );
}
