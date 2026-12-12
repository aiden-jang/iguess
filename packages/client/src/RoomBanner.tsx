import type { RoomBannerProps } from "./roomBanner.types";
import { LobbyControls } from "./LobbyControls";
import { Countdown } from "./Countdown";
import { TIER_LABEL } from "./gameModes";
import { StudioSketch } from "./StudioSketch";
import { isAI } from "./roomView";
import { teamScoreLine } from "./teamBattle";
import { ResultsTitle } from "./ResultsTitle";
import { Icon } from "./Icon";
import { ChoiceArt } from "./ChoiceArt";
import "./lobby-studio.css";

export function RoomBanner(props: RoomBannerProps) {
  const {
    phase,
    turnEnd,
    connected,
    settings,
    game,
    isDrawer,
    wordChoices,
    chooseWord,
    skipWord,
    players,
    wordLetters,
    effectiveMode,
  } = props;
  const drawer = game?.drawerId
    ? playerName(players, game.drawerId)
    : "Someone";
  const round =
    (game?.totalRounds ?? 1) > 1
      ? `Round ${game?.round ?? 1} of ${game?.totalRounds}`
      : null;
  const teamScore = game?.teamScore;
  const letterCount = wordLetters.filter((letter) => letter !== " ").length;
  const choosingTimer = (
    <Countdown
      endsAt={game?.turnEndsAt ?? null}
      serverNow={game?.serverNow}
      durationMs={15_000}
    />
  );
  return (
    <div key={phase} className="play-banner" data-phase={phase}>
      {phase === "lobby" && <LobbyControls {...props} />}
      {phase === "ended" && <ResultsTitle {...props} />}
      {phase === "choosing" && (
        <>
          {isDrawer && wordChoices ? (
            <div className="word-zone">
              <div className="choice-heading">
                <div>
                  {round && <p className="turn-meta">{round}</p>}
                  <h1 tabIndex={-1}>Pick your next masterpiece.</h1>
                </div>
                {choosingTimer}
              </div>
              <div className="word-tiles">
                {wordChoices.options.map((c) => (
                  <button
                    key={c.word}
                    type="button"
                    className="word-choice"
                    data-tier={c.tier}
                    data-long={c.word.length > 15 || undefined}
                    disabled={!connected}
                    onClick={() => chooseWord(c.word)}
                    title={`${c.tier} difficulty`}
                  >
                    <small className="word-difficulty">{c.tier}</small>
                    <ChoiceArt word={c.word} tier={c.tier} />
                    <strong>{c.word}</strong>
                    <span className="choice-value">
                      {effectiveMode !== "team-battle" &&
                        `${TIER_LABEL[c.tier]} points`}
                      <Icon name="arrow" />
                    </span>
                  </button>
                ))}
              </div>
              <div className="choice-bottom">
                <p>Pick one. You have 15 seconds.</p>
                {wordChoices.canSkip && (
                  <button
                    type="button"
                    disabled={!connected}
                    onClick={skipWord}
                    title="Skip these words for three new ones (once per game)"
                  >
                    <Icon name="restart" /> Swap words
                    <span className="sr-only"> (skip this set)</span>
                    <small>Once per game</small>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="word-zone">
              <StudioSketch />
              <div>
                <h1 tabIndex={-1}>
                  {isDrawer
                    ? "Loading your words…"
                    : `${drawer} is picking a word…`}
                </h1>
                {round && <p className="turn-meta">{round}</p>}
              </div>
              {choosingTimer}
            </div>
          )}
        </>
      )}
      {phase === "intermission" && (
        <div className="turn-recap" role="status">
          <h1 tabIndex={-1}>
            {turnEnd ? (
              <>
                The word was <strong>{turnEnd.word}</strong>
              </>
            ) : (
              "Revealing the word…"
            )}
          </h1>
          <p>
            {game?.guessedIds.length
              ? "Recognizable, apparently. Next turn coming up."
              : "An abstract interpretation. Next turn coming up."}
          </p>
        </div>
      )}
      {phase === "playing" && (
        <>
          <div className="turn-heading">
            <h1 tabIndex={-1}>
              {isDrawer ? (
                <>
                  Your word is <strong>{wordLetters.join("") || "…"}</strong>
                </>
              ) : (
                `${isAI(game?.drawerId) ? "The AI" : drawer} is drawing`
              )}
            </h1>
            <p className="turn-meta">
              {round ? `${round} · ` : ""}
              Turn {(game?.turnIndex ?? 0) + 1} of {game?.totalTurns ?? 0}
              {!isDrawer &&
                wordLetters.length > 0 &&
                ` · ${letterCount} ${letterCount === 1 ? "letter" : "letters"}`}
            </p>
          </div>
          <Countdown
            endsAt={game?.turnEndsAt ?? null}
            durationMs={settings.turnSeconds * 1000}
            serverNow={game?.serverNow}
          />
          {!isDrawer && wordLetters.length > 0 && (
            <div
              className="word-tiles"
              role="img"
              aria-label={`Hint: ${wordLetters.map((letter) => (letter === " " ? "word break" : letter || "blank")).join(" ")}`}
            >
              {wordLetters.map((letter, index) => (
                <span
                  key={index}
                  className={letter === " " ? "word-gap" : undefined}
                >
                  {letter}
                </span>
              ))}
            </div>
          )}
        </>
      )}
      {phase !== "ended" && teamScore && (
        <p className="team-score" role="status" aria-label="Team score">
          {teamScoreLine(teamScore)}
        </p>
      )}
    </div>
  );
}
function playerName(players: { id: string; name: string }[], id: string) {
  return players.find((p) => p.id === id)?.name ?? "Someone";
}
