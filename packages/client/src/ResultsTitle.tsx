import type { PlayerInfo } from "@iguess/shared";
import { AvatarFace } from "./AvatarFace";
import { ComicBurst, ComicRobot, ComicStar } from "./ComicArt";
import { Icon } from "./Icon";
import type { RoomBannerProps } from "./roomBanner.types";
import { isAI } from "./roomView";
import { teamOutcome, teamScoreLine } from "./teamBattle";
import "./results.css";

function ResultPoster({ title, won }: { title: string; won: boolean }) {
  const headline = title.toUpperCase();
  return (
    <div className="result-poster">
      <svg
        aria-hidden="true"
        viewBox="0 0 900 222"
        preserveAspectRatio="xMidYMid slice"
        stroke="#201e1a"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      >
        <ComicBurst x={450} y={120} />
        <ComicStar x={740} y={123} scale={0.95} color="#fff6df" />
        <ComicStar x={159} y={165} scale={0.7} color="#fff6df" />
        <ComicStar x={252} y={44} scale={0.65} color="#fff6df" />
        <ComicStar x={685} y={40} scale={0.66} color="#f34a32" />
        <ComicStar x={735} y={186} scale={0.62} color="#f34a32" />
        {won && (
          <g
            className="result-trophy"
            strokeWidth="5"
            transform="translate(38 55) rotate(-14 50 50)"
          >
            <path
              fill="#fffae6"
              d="M6 8q-34-12-28 22t41 20L26 38Q-21 42-11 20L6 24M92 10q33-11 31 20t-41 20L75 38Q121 42 111 20L92 24"
            />
            <path
              fill="#f34a32"
              d="M2 0H98Q96 67 58 72L58 90H88V106H13V90H42V72Q4 66 2 0Z"
            />
            <path
              fill="#ffd354"
              strokeWidth="3.5"
              d="M50 11l6 15 17 2-12 11 3 16L50 46 36 55 39 38 27 28 44 26Z"
            />
          </g>
        )}
        <g transform="translate(772 108) rotate(-12) scale(.47)">
          <ComicRobot />
        </g>
      </svg>
      <h1
        tabIndex={-1}
        aria-label={title}
        style={{ fontSize: `clamp(6cqi, ${99 / headline.length}cqi, 12cqi)` }}
      >
        {headline}
      </h1>
    </div>
  );
}

export function ResultsTitle({
  game,
  resultRanked,
  connected,
  youAreHost,
  youId,
  effectiveMode,
  players,
  startGame,
  copyResults,
  resultsCopied,
  resultsFallback,
  resultSummary,
}: RoomBannerProps) {
  const team = game?.teamScore;
  const ranked = resultRanked.filter((player) => !player.spectator);
  const score = (player: PlayerInfo) => game?.scores[player.id] ?? 0;
  const high = ranked[0] ? Math.max(0, score(ranked[0])) : 0;
  const leaders = ranked.filter((player) => score(player) === high);
  const winner =
    !team && high > 0 && leaders.length === 1 ? leaders[0] : undefined;
  const title = team
    ? teamOutcome(team)
    : high === 0
      ? "No points!"
      : winner
        ? `${winner.name} wins!`
        : "It’s a tie!";
  const minHumans = effectiveMode === "classic" ? 2 : 1;
  const canRematch =
    players.filter((player) => !isAI(player.id) && player.connected !== false)
      .length >= minHumans;

  return (
    <>
      <div className="results-title">
        <ResultPoster
          title={title}
          won={team ? team.human !== team.ai : high > 0}
        />
        <div className="result-actions">
          <button
            className="lift result-rematch"
            onClick={startGame}
            disabled={!youAreHost || !connected || !canRematch}
          >
            {youAreHost && <Icon name="restart" />}
            {youAreHost ? "Play again" : "Waiting for the host"}
          </button>
          <button className="lift result-copy" onClick={copyResults}>
            <Icon name={resultsCopied ? "check" : "copy"} />
            {resultsCopied ? "Copied" : "Copy results"}
          </button>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(resultSummary())}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-describedby="external-link-hint"
          >
            Post to X ↗
          </a>
          {youAreHost && !canRematch && (
            <small>Invite another player to play again.</small>
          )}
          {resultsFallback && (
            <label className="results-fallback">
              Copy the result summary
              <textarea
                readOnly
                value={resultsFallback}
                onFocus={(event) => event.target.select()}
              />
            </label>
          )}
        </div>
      </div>
      <section className="result-standings">
        <h2>Standings</h2>
        {team ? (
          <p className="team-score" role="status" aria-label="Team score">
            {teamScoreLine(team)}
          </p>
        ) : (
          <ol className="result-podium">
            {ranked.map((player) => (
              <li
                key={player.id}
                data-winner={high > 0 && score(player) === high}
              >
                <span>
                  {high > 0
                    ? ranked.findIndex((p) => score(p) === score(player)) + 1
                    : "–"}
                </span>
                <AvatarFace
                  value={isAI(player.id) ? "👽" : (player.avatar ?? "🐶")}
                />
                <span className="podium-name">
                  {player.name}
                  {player.id === youId && <small> You</small>}
                </span>
                <strong>{score(player)}</strong>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
