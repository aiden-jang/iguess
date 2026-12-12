import type { WordTier } from "@iguess/shared";

function Sketch({ word, tier }: { word: string; tier: WordTier }) {
  switch (word) {
    case "cat":
      return (
        <>
          <path
            d="M55 54 48 21l28 18Q97 30 114 38l25-19-3 38Q149 98 94 100T55 54"
            fill="var(--art-fill)"
          />
          <path d="m77 61 1 3m31-4-1 3M90 74l5 3 5-4m-5 4q-4 10-11 4m11-4q6 9 11 3M70 74l-30-6m31 13-32 4m81-12 29-8m-28 14 31 6M148 35l9-7m-5 15 11-1" />
        </>
      );
    case "lighthouse":
      return (
        <>
          <path d="M46 103q8 4 16 0t16 0 16 0 16 0 16 0 16 0M53 111q8 4 17 0m36 2q10 4 21 0" />
          <path
            d="m74 101 9-53h24l9 54M76 48h36M82 44V26h24v18m-29-18 17-14 18 14z"
            fill="var(--art-fill)"
          />
          <path d="M94 32v6m-13 25 27-9m-30 25 32-9m-34 24 37-10M68 31l-33-8m33 16-32 6m85-15 35-7m-35 16 36 7" />
        </>
      );
    case "nostalgia":
      return (
        <>
          <path d="m43 26 80-13 13 81-79 12Z" fill="var(--art-fill)" />
          <path d="m57 18 88 11-12 85-86-11Z" fill="var(--panel)" />
          <path d="m67 29 66 9-7 53-67-9Z" fill="var(--art-fill)" />
          <path d="m62 68 22-17 12 17 11-8 20 17M109 50a5 5 0 1 0 .1-.1M68 94l25 3m53-78 6-9m-1 14 12-3" />
        </>
      );
  }

  // For open-ended and custom vocabulary, illustrate the challenge instead of the answer.
  switch (tier) {
    case "easy":
      return (
        <>
          <path
            d="M101 27C62 17 39 50 58 84S144 103 134 54Q128 26 92 25"
            fill="var(--art-fill)"
          />
          <path d="M79 54v5m28-7 1 5M77 70q16 19 34-3m29-34 9-9m-3 18 13-1M47 80l-10 6m15 2-6 9" />
        </>
      );
    case "medium":
      return (
        <>
          <path
            d="M70 29q23-20 45-1 28-6 24 19 27 25-4 36-5 26-34 15-21 17-34-6-31 3-20-26-17-18 6-28 1-17 17-9Z"
            fill="var(--art-fill)"
          />
          <path d="M68 49q17-10 25 0m14 0 10-3M78 55v5m33-5v5M84 79q6-8 23-4m14-38 7-8m-4 13 12-3M39 79l-8 8m18 3-3 9" />
        </>
      );
    case "hard":
      return (
        <>
          <path
            d="M73 31Q56 1 95 26q16-24 24 6 51-28 21 15 34 12 2 27 29 40-13 16 3 33-26 6-28 35-25 0-43 23-23-12-39-15-5-25-28-36 6-21-5-27 17-7Z"
            fill="var(--art-fill)"
          />
          <path d="M50 48q4-29 61-12t22 57M61 72q-3 35 55 16t25-50M45 27l-9-6m-1 17-14-1m127 55 9 11m-18-2 3 11" />
          <path d="M72 51l10 9-10 6m41-16-10 9 11 5M80 79l7-5 7 5 7-6 7 4M154 14l-4 12h10l-7 11" />
        </>
      );
  }
}

export function ChoiceArt(props: { word: string; tier: WordTier }) {
  return (
    <svg
      className="choice-doodle"
      viewBox="0 0 190 124"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <Sketch {...props} />
    </svg>
  );
}
