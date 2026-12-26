import type { ReactNode } from "react";

export function Mark({ children }: { children: ReactNode }) {
  return (
    <strong className="marked">
      {children}
      <svg viewBox="0 0 210 18" preserveAspectRatio="none" aria-hidden>
        <path
          d="M4 15Q80 -1 206 7 M42 16Q134 6 184 10"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    </strong>
  );
}
export function Swoop() {
  return (
    <svg className="swoop" viewBox="0 0 180 85" aria-hidden>
      <path
        d="M6 48C38 73 91 66 94 34C98 -2 48 18 70 43Q102 84 168 29M143 32L171 26L165 54"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function Rays() {
  return (
    <svg className="rays" viewBox="0 0 65 65" aria-hidden>
      <path
        d="M8 28L16 4M24 40L50 15M34 54L60 49"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SampleSnail() {
  return (
    <svg
      viewBox="0 0 900 600"
      role="img"
      aria-label="A quick snail drawing"
      fill="none"
      stroke="#252f4e"
      strokeWidth="11"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        fill="#ffcc79"
        d="M199 388C119 230 210 89 355 107Q560 130 523 356L496 410Z"
      />
      <path
        d="M366 271q-1 31-36 9c-48-46 42-89 73-36 48 101-111 122-126 30-15-129 185-127 189 12 1 139-262 145-247-54 11-109 163-151 250-50"
        stroke="#cf7144"
        strokeWidth="12"
      />
      <path
        fill="#a8e2c8"
        d="M121 384Q329 400 480 370Q531 358 558 306C617 147 802 279 688 374L661 404C663 504 134 510 121 384Z"
      />
      <path d="M599 243L575 169M677 236l36-92" />
      <ellipse cx="568" cy="151" rx="21" ry="25" />
      <ellipse cx="720" cy="122" rx="23" ry="24" />
      <path strokeWidth="17" d="M576 151l1 3m150-30 0 3" />
      <path d="M625 305q32 31 55-14" />
      <path strokeWidth="13" stroke="#ff957b" d="M595 310l12-4m86-12 11-5" />
      <path
        strokeWidth="6"
        stroke="#46a587"
        d="M296 419q10 11 20 0q12 12 24 1"
      />
      <path strokeWidth="8" stroke="#485edc" d="M111 292l-51 9m61 26-32 9" />
      <path strokeWidth="8" d="M179 508Q369 497 494 508L691 497m19-2 45-2" />
    </svg>
  );
}

export function Flight() {
  return (
    <svg
      className="relay-flight"
      viewBox="0 0 500 164"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path
        strokeWidth="3.5"
        strokeDasharray="7 10"
        d="M9 124C27 40 182 59 161 122S53 84 211 65Q260 58 307 75"
      />
      <path
        d="M292 62L449 13L391 143L348 85Z"
        stroke="var(--print)"
        fill="var(--sun)"
        strokeWidth="5"
      />
      <path
        d="M348 85L448 14L364 105L325 128Z"
        stroke="var(--print)"
        fill="#fff7e3"
        strokeWidth="5"
      />
      <path
        d="M326 125L330 104L349 85L448 14"
        stroke="var(--print)"
        fill="var(--vermilion)"
        strokeWidth="4"
      />
      <path d="M341 98L348 85L437 21" stroke="var(--print)" strokeWidth="5" />
      <path
        d="M376 87l-1 3m28-18-1 3m-16 16q11 2 14-8"
        stroke="var(--print)"
        strokeWidth="5"
      />
      <path strokeWidth="5" d="M449 67l23-8m-31 24 21 3m-29 10 14 12" />
    </svg>
  );
}
