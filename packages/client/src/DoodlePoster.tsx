import { ComicRobot, ComicStar, ComicBurst } from "./ComicArt";

function Lettering({
  words,
  width,
  color,
}: {
  words: string;
  width: number;
  color: string;
}) {
  const type = { textLength: width, lengthAdjust: "spacingAndGlyphs" };
  return (
    <g
      textAnchor="middle"
      fontWeight="700"
      fontSize="135"
      letterSpacing="-.02em"
      paintOrder="stroke fill"
    >
      <text {...type} strokeWidth="16" x="1" y="10" fill="#201e1a">
        {words}
      </text>
      <text {...type} strokeWidth="13" fill={color}>
        {words}
      </text>
    </g>
  );
}

export function DoodlePoster() {
  return (
    <svg
      className="doodle-poster"
      viewBox="0 0 780 610"
      fill="none"
      stroke="#201e1a"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <ComicBurst x={374} y={390} />
      <g transform="translate(397 131) rotate(-3) skewX(-8)">
        <Lettering width={645} color="#fffdf4" words="DRAW BADLY." />
      </g>
      <g transform="translate(385 255) rotate(-3) skewX(-8)">
        <Lettering width={699} color="#f44a30" words="GUESS WILDLY." />
      </g>
      <ComicStar x={47} y={66} scale={0.87} color="#f44a30" />
      <ComicStar x={742} y={146} scale={0.92} />
      <ComicStar x={562} y={317} scale={0.8} />
      <ComicStar x={379} y={412} scale={0.73} color="#f44a30" />
      <ComicStar x={43} y={389} scale={0.8} />
      <ComicStar x={713} y={569} scale={0.75} />
      <g transform="translate(46 435) rotate(-13) scale(1.05)">
        <ComicRobot />
      </g>
      <g
        className="poster-conversation"
        transform="translate(247 294) rotate(-4)"
      >
        <path
          strokeWidth="6"
          fill="white"
          d="M2 48C7 -19 282 -21 282 47Q282 105 84 95L31 114 47 89Q0 76 2 48Z"
        />
        <text
          x="141"
          y="63"
          fontSize="43"
          fontWeight="650"
          textAnchor="middle"
          fill="#201e1a"
          stroke="none"
        >
          A toaster?
        </text>
      </g>
      <g transform="translate(466 352) rotate(9)" strokeWidth="6">
        <path fill="white" d="M0 0L242 -12 253 243 -9 258Z" />
        <path fill="#fff6df" d="M-9 12L233 -3 242 251 -15 267Z" />
        <path
          fill="#ffd34e"
          strokeWidth="4"
          d="M48 -4l8-6-4-6 7-6 111-6-5 9 8 8-5 9 7 6-7 6-110 6 4-7-9-5Z"
        />
        <g
          className="poster-cat"
          transform="translate(12 13) rotate(-9 118 114) scale(.91)"
          strokeWidth="7"
        >
          <path d="M35 74L33 24 77 60Q110 53 139 59L179 23 178 80C212 158 19 170 35 74Z" />
          <path d="M70 142Q41 182 57 208Q66 225 96 217Q124 229 142 215L163 214Q178 208 154 141M169 187C222 195 202 140 222 139M79 189L79 214m28-23-1 23m30-24-2 24" />
          <path d="M77 85v6m61-11v9m-45 18q12 16 17-2 12 19 17 0M25 100L6 97m22 15-19 6m178-22 21-9m-18 21 21 3" />
          <path stroke="#f44a30" strokeWidth="10" d="M61 103l8 1m80-6 10-1" />
        </g>
      </g>
      <g transform="translate(623 522) rotate(-46)" strokeWidth="6">
        <path fill="#f44a30" d="M68 -34h245v69H68Z" />
        <path fill="#ff8963" d="M68 -34h245v20H68Z" />
        <path fill="#b32922" d="M68 16h245v19H68Z" />
        <path fill="#ffe4ad" d="M0 0L68 -34L77 -13L68 0L79 14L68 35Z" />
        <path fill="#201e1a" d="M0 0L26 -12L28 13Z" />
      </g>
      <g transform="translate(295 515) rotate(-9) scale(.91)" strokeWidth="7">
        <path strokeWidth="43" d="M-77 142Q38 184 66 46" />
        <path
          stroke="white"
          strokeWidth="4"
          d="M-45 137l1 34m22-38 4 34m12-44 14 33m5-48 24 27m-7-41 27 22m-17-39 31 16"
        />
        <path
          fill="white"
          d="M23 39Q5 -4 17 -21T42 -18L46 -1L90 -39Q117 -60 127 -48Q137 -35 115 -19L86 5Q117 3 108 27Q121 41 103 51Q107 70 63 64Z"
        />
        <path d="M86 5Q60 14 80 29Q61 39 84 52M93 24L83 29M41 -8Q71 -3 51 22" />
        <path fill="#f44a30" d="M29 29L78 57Q87 62 73 81L12 47Q16 25 29 29Z" />
      </g>
      <path strokeWidth="6" d="M21 447l-18 -12M16 469L2 465" />
    </svg>
  );
}
