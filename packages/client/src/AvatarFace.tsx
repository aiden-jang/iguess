import { AVATARS } from "@iguess/shared";
const names = [
  "Unbothered",
  "Mildly interested",
  "Quietly judging",
  "Holding it together",
  "Soft launch",
  "Just observing",
  "Very official",
  "Many opinions",
  "New here",
  "Off duty",
  "Still awake",
  "Incognito",
  "Lunch break",
  "Thirsty",
  "Sudden thought",
  "Seen enough",
];
const inks = ["#ffd354", "#ff9680", "#bdb2ef", "#88d4ba", "#ffbc7b"];
const avatarIndex = (value: string) =>
  Math.max(0, (AVATARS as readonly string[]).indexOf(value));
export const avatarName = (value: string) => names[avatarIndex(value)]!;
export function AvatarFace({ value }: { value: string }) {
  const index = avatarIndex(value);
  const mouths = [
    "M24 43h16",
    "M22 41q10 12 20 0",
    "m25 46 14-4",
    "M24 43q8-8 16 0",
  ];
  return (
    <span className="avatar-portrait" data-avatar={value}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        stroke="#241e19"
        strokeWidth="3.7"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <g transform={`rotate(${index % 2 ? 6 : -7} 32 32)`}>
          <path
            d={
              index % 2
                ? "M5 32Q5 6 30 5Q57 3 59 31Q60 57 34 59Q6 60 5 32Z"
                : "M6 30Q7 3 34 5Q58 6 58 31Q58 57 33 59Q5 60 6 30Z"
            }
            fill={inks[index % inks.length]}
          />
          {value === "👽" ? (
            <g strokeWidth="3">
              <rect
                x="13"
                y="17"
                width="38"
                height="31"
                rx="9"
                fill="#fff6df"
              />
              <path d="M32 17v-6M23 29v4m18-4v4M29 39h6" strokeWidth="4" />
              <path stroke="#c32e19" d="M10 29v7m44-7v7" />
            </g>
          ) : (
            <g>
              <path
                className="avatar-eyes"
                strokeWidth="5.4"
                d={
                  index % 4 === 2
                    ? "m17 28q4-8 9 0m11 0q5-8 9 0"
                    : index % 4 === 3
                      ? "M22 29h5m13 0h5"
                      : "m22 25 0 5m20-5v5"
                }
              />
              <path d={mouths[index % mouths.length]} />
              {index >= 8 && (
                <path
                  d={index % 2 ? "M17 17q14-7 30 1" : "m18 19 8-3m12-1 8 3"}
                />
              )}
              {index === 9 && <path d="M7 18h50M19 17l4-11h19l5 11" />}
              {index === 14 && <path d="m32 8 3 7-8 3 5 6" />}
            </g>
          )}
        </g>
      </svg>
    </span>
  );
}
