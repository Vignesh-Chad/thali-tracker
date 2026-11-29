/**
 * Status shown as icon + text, never colour alone, so it reads for colour-blind
 * users, in greyscale and in forced-colours mode. The icon shape differs per
 * status (▼ ✓ ▲) and the label says it in words.
 */
const ICONS = {
  below: <path d="M8 11l4 4 4-4" />,
  in: <path d="M7.5 12.5l3 3 6-6.5" />,
  above: <path d="M8 13l4-4 4 4" />,
};

export default function StatusChip({ status, label, detail }) {
  return (
    <span className={`status-chip status-${status}`}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <circle cx="12" cy="12" r="11" className="status-dot" />
        <g fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="status-glyph">
          {ICONS[status]}
        </g>
      </svg>
      <strong>{label}</strong>
      {detail && <span className="status-detail">{detail}</span>}
    </span>
  );
}
