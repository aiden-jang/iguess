import { useId, type ReactNode } from "react";

type Point = { x: number; y: number };

export function ComicBurst({ x, y }: Point) {
  const dots = useId();
  return (
    <g stroke="none">
      <defs>
        <pattern id={dots} width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="2.5" fill="#df6d24" />
        </pattern>
      </defs>
      <g transform={`translate(${x} ${y})`} fill="#ffe480">
        {Array.from({ length: 20 }, (_, index) => (
          <path
            key={index}
            transform={`rotate(${index * 18})`}
            d="M0 0L-78 -990H78Z"
          />
        ))}
      </g>
      <path
        fill={`url(#${dots})`}
        opacity=".76"
        d="M-5 -5h230L0 170ZM990 -100L490 610H970ZM-5 610V385L425 615Z"
      />
    </g>
  );
}

export function ComicStar({
  x,
  y,
  scale = 1,
  color = "#fff6df",
}: Point & { scale?: number; color?: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${scale})`}
      strokeWidth="4"
      fill={color}
      d="M-25 0Q-4 -3 0 -30Q5 -3 24 0Q5 3 0 29Q-5 2 -25 0Z"
    />
  );
}

export function ComicRobot({ face }: { face?: ReactNode }) {
  return (
    <g strokeWidth="7">
      <path fill="#8bd5c0" d="M-3 320Q-5 194 71 181L184 180Q246 177 259 320Z" />
      <path fill="#201e1a" d="M72 167h104v45q-50 26-104 0z" />
      <path
        stroke="#fff6df"
        strokeWidth="4"
        d="M77 194q49 18 93 0M77 205q49 18 93 0"
      />
      <path fill="#201e1a" d="M97 13L80 -36L88 -39L110 11Z" />
      <circle cx="80" cy="-42" r="20" fill="#f44a30" />
      <circle stroke="none" fill="white" cx="75" cy="-49" r="6" />
      <rect x="224" y="65" width="44" height="72" rx="18" fill="#f44a30" />
      <rect x="0" width="237" height="186" rx="41" fill="#53af9c" />
      <rect x="19" width="231" height="186" rx="41" fill="#8bd5c0" />
      <path stroke="white" strokeWidth="6" d="M41 42Q42 18 69 18H149" />
      <rect x="48" y="30" width="184" height="134" rx="30" fill="#fff6df" />
      <rect x="-15" y="62" width="42" height="76" rx="14" fill="#f44a30" />
      <path strokeWidth="4" d="M-3 78v41m15-43v46" />
      {face ?? (
        <>
          <g stroke="none" fill="#201e1a">
            <ellipse cx="119" cy="85" rx="12" ry="23" />
            <ellipse cx="187" cy="81" rx="12" ry="23" />
            <path fill="#fff6df" d="M104 81l16 6-16 5m68-12l17 7-17 5" />
          </g>
          <path strokeWidth="6" d="M99 58q9-10 22-10m52 0q14-3 22 5" />
          <path
            fill="#201e1a"
            strokeWidth="4"
            d="M108 120Q157 129 194 107Q164 182 108 120Z"
          />
          <path
            stroke="none"
            fill="#f44a30"
            d="M134 138q18-16 34 0q-16 10-34 0"
          />
          <path stroke="#f44a30" strokeWidth="9" d="M83 108l12-3m108-5 12-3" />
        </>
      )}
      <path fill="#ffd34e" d="M104 246h99v65h-99z" />
      <circle cx="129" cy="265" r="9" fill="#f44a30" strokeWidth="4" />
      <path d="M154 265h30" />
    </g>
  );
}
