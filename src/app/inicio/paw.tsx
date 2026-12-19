/** Shared paw drawing, defined once per page and drawn with `<Paw />`. */
export function PawSprite() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        <symbol id="landing-paw" viewBox="0 0 64 64">
          <ellipse cx="14" cy="26" rx="6.5" ry="8.5" transform="rotate(-20 14 26)" />
          <ellipse cx="26" cy="13" rx="6.5" ry="9" />
          <ellipse cx="40" cy="13" rx="6.5" ry="9" />
          <ellipse cx="51" cy="26" rx="6.5" ry="8.5" transform="rotate(20 51 26)" />
          <path d="M32 30c-9 0-18 11-18 19 0 6 5 9 10 8 4-1 5-3 8-3s4 2 8 3c5 1 10-2 10-8 0-8-9-19-18-19z" />
        </symbol>
      </defs>
    </svg>
  );
}

export function Paw({ size, fill = "#38bdf8", className, style }: { size: number; fill?: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} fill={fill} aria-hidden="true" focusable="false" className={className} style={style}>
      <use href="#landing-paw" />
    </svg>
  );
}
