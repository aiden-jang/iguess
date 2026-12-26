import { ComicRobot, ComicStar, ComicBurst } from "./ComicArt";

import "./poster-motion.css";

const sketches = [
  {
    guess: "A toaster?",
    lines: [
      "M35 74L33 24 77 60Q110 53 139 59L179 23 178 80C212 158 19 170 35 74Z",
      "M70 142Q41 182 57 208Q66 225 96 217Q124 229 142 215L163 214Q178 208 154 141M169 187C222 195 202 140 222 139M79 189L79 214m28-23-1 23m30-24-2 24",
      "M77 85v6m61-11v9m-45 18q12 16 17-2 12 19 17 0M25 100L6 97m22 15-19 6m178-22 21-9m-18 21 21 3",
    ],
  },
  {
    guess: "A burger?",
    lines: [
      "M37 119Q31 36 106 36Q181 37 177 117Q113 136 37 119ZM107 35L104 19m0-2a8 8 0 1 1 1 0",
      "M37 115C-66 181 282 174 177 114M37 154Q102 217 174 153M69 187l-15 32m47-27-2 24m38-30 16 33M64 142h6m33 3h6m30-2h6",
      "M64 82Q77 68 91 89Q73 94 64 82ZM125 88Q132 72 150 78Q144 92 125 88ZM99 103q8 10 18-1M23 55l-16-4m12-16-3 28m179-4 17-3m-11-8 3 19",
    ],
  },
  {
    guess: "A mop?",
    lines: [
      "M42 137C-29 -7 235 -11 176 138",
      "M42 137C26 167 6 119 3 143Q2 179 41 172C38 222 67 216 73 170Q84 261 106 221L111 173Q149 253 153 202L147 172Q210 213 191 180Q170 166 176 138",
      "M65 82q9-17 22 0m42-2q9-18 21-2m-53 18q2 19 19 15l9-17ZM56 58l8-6m10-5 5-2M187 36a13 13 0 1 0 1 0m11-27a6 6 0 1 0 1 0",
    ],
  },
];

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
        <g
          fontSize="43"
          fontWeight="650"
          textAnchor="middle"
          fill="#201e1a"
          stroke="none"
        >
          {sketches.map(({ guess }) => (
            <text className="poster-beat" key={guess} x="141" y="63">
              {guess}
            </text>
          ))}
          <text className="poster-thinking" x="141" y="57">
            ...
          </text>
        </g>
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
          {sketches.map(({ guess, lines }) => (
            <g className="poster-beat" key={guess}>
              {lines.map((line) => (
                <path key={line} pathLength={1} d={line} />
              ))}
              <path
                pathLength={1}
                stroke="#f44a30"
                strokeWidth="10"
                d="M61 103l8 1m80-6 10-1"
              />
            </g>
          ))}
        </g>
      </g>
      <g className="poster-pencil">
        <g transform="translate(623 522) rotate(-46)" strokeWidth="6">
          <path fill="#f44a30" d="M68 -34h245v69H68Z" />
          <path fill="#ff8963" d="M68 -34h245v20H68Z" />
          <path fill="#b32922" d="M68 16h245v19H68Z" />
          <path fill="#ffe4ad" d="M0 0L68 -34L77 -13L68 0L79 14L68 35Z" />
          <path fill="#201e1a" d="M0 0L26 -12L28 13Z" />
        </g>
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
