import type { PlayerInfo } from "@iguess/shared";
import { AvatarFace } from "./AvatarFace";
import { ClubFace } from "./ClubFace";
import { Icon } from "./Icon";
import type { RoomBannerProps } from "./roomBanner.types";
import { isAI } from "./roomView";
import { teamOutcome, teamScoreLine } from "./teamBattle";
import "./results.css";

function ResultFace({ player }: { player?: PlayerInfo }) {
  return player ? (
    <AvatarFace value={isAI(player.id) ? "👽" : (player.avatar ?? "🐶")} />
  ) : (
    <ClubFace />
  );
}

export function ResultsTitle({
  game,
  resultRanked,
  connected,
  youAreHost,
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
  const podium = ranked.slice(0, Math.max(3, leaders.length));
  const minHumans = effectiveMode === "classic" ? 2 : 1;
  const canRematch =
    players.filter((player) => !isAI(player.id) && player.connected !== false)
      .length >= minHumans;

  return (
    <div className="results-title">
      <div className="winner-sticker" aria-hidden>
        <ResultFace player={winner} />
        {winner && <span>nice.</span>}
      </div>
      <h1 tabIndex={-1}>
        {team
          ? teamOutcome(team)
          : high === 0
            ? "No points. Incredible commitment."
            : winner
              ? `${winner.name} takes it.`
              : "Joint custody of first place."}
      </h1>
      {team ? (
        <p className="team-score" role="status" aria-label="Team score">
          {teamScoreLine(team)}
        </p>
      ) : (
        <p>
          {high > 0
            ? `${high} ${high === 1 ? "point" : "points"}. Questionable art. A solid result.`
            : "Let’s call that experimental."}
        </p>
      )}
      {!team && high > 0 && (
        <ol className="result-podium" aria-label="Top scores">
          {podium.map((player) => (
            <li key={player.id} data-winner={score(player) === high}>
              <ResultFace player={player} />
              <span className="podium-name">{player.name}</span>
              <strong>{score(player)}</strong>
            </li>
          ))}
        </ol>
      )}
      <div className="result-actions">
        <button
          className="lift result-rematch"
          onClick={startGame}
          disabled={!youAreHost || !connected || !canRematch}
        >
          {youAreHost ? "Play again" : "Waiting for the host"}
          {youAreHost && <Icon name="arrow" />}
        </button>
        <button className="lift result-copy" onClick={copyResults}>
          {resultsCopied ? "Copied ✓" : "Copy results"}
          {!resultsCopied && <Icon name="copy" />}
        </button>
        <a
          href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(resultSummary())}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-describedby="external-link-hint"
        >
          Post to X ↗
        </a>
      </div>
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
  );
}
