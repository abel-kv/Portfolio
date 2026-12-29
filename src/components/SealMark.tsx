interface Props {
  size?: number;
  glyph?: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Vermilion stamp seal — a square with ragged ink-stamped edges and a kanji
 * inside. SVG filter adds the characteristic uneven stamp texture.
 */
export function SealMark({ size = 36, glyph = "印", className, style }: Props) {
  const id = `seal-rough-${glyph}`;
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      style={style}
      aria-hidden="true"
    >
      <defs>
        <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="2.1" numOctaves="2" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="1.6" />
        </filter>
      </defs>
      <g filter={`url(#${id})`}>
        <rect x="6" y="6" width="52" height="52" rx="2" fill="#c33028" />
        <rect
          x="6"
          y="6"
          width="52"
          height="52"
          rx="2"
          fill="none"
          stroke="#f3eee3"
          strokeOpacity="0.22"
          strokeWidth="1.6"
        />
      </g>
      <text
        x="32"
        y="44"
        textAnchor="middle"
        fontFamily="serif"
        fontSize="34"
        fill="#f3eee3"
        style={{ fontWeight: 700 }}
      >
        {glyph}
      </text>
    </svg>
  );
}
