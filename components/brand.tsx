/** Three slanted strokes — the tally mark behind Didn't Get It. */
export function BrandMark({ onBoard }: { onBoard?: boolean }) {
  return (
    <span
      aria-hidden
      className={`inline-grid size-8 shrink-0 place-items-center rounded-lg ${
        onBoard ? "bg-board-raised ring-1 ring-board-line" : "bg-board"
      }`}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none">
        <rect x="4.5" y="5" width="3.2" height="14" rx="1.2" transform="skewX(-8)" fill="#eef3ef" fillOpacity="0.45" />
        <rect x="10.4" y="5" width="3.2" height="14" rx="1.2" transform="skewX(-8)" fill="#ffe03d" />
        <rect x="16.3" y="5" width="3.2" height="14" rx="1.2" transform="skewX(-8)" fill="#ffe03d" />
      </svg>
    </span>
  );
}
