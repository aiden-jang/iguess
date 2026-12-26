import type { PlayerInfo } from "@iguess/shared";
import { AvatarFace } from "./AvatarFace";
import { ComicBurst, ComicRobot, ComicStar } from "./ComicArt";
import { HostSettings } from "./HostSettings";
import { Icon } from "./Icon";
import type { RoomBannerProps } from "./roomBanner.types";
import { isAI } from "./roomView";
import { teamOutcome, teamScoreLine } from "./teamBattle";
import "./results.css";

function ResultPoster({
  title,
  won,
  deck,
}: {
  title: string;
  won: boolean;
  deck: string;
}) {
  const headline = title.toUpperCase();
  return (
    <div className="result-poster">
      <svg
        aria-hidden="true"
        viewBox="0 0 900 180"
        preserveAspectRatio="none"
        stroke="#201e1a"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      >
        <ComicBurst x={450} y={84} />
        <ComicStar x={727} y={116} scale={0.95} color="#fff6df" />
        <ComicStar x={179} y={142} scale={0.7} color="#fff6df" />
        <ComicStar x={198} y={33} scale={0.65} color="#fff6df" />
        <ComicStar x={709} y={36} scale={0.66} color="#f34a32" />
        <ComicStar x={765} y={160} scale={0.62} color="#f34a32" />
        {won && (
          <g
            className="result-trophy"
            strokeWidth="5"
            transform="translate(42 39) rotate(-14 50 50)"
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
        <g
          className="result-robot"
          transform="translate(759 83) rotate(-10) scale(.47)"
        >
          <ComicRobot />
        </g>
      </svg>
      <div className="result-headline">
        <h1
          tabIndex={-1}
          aria-label={title}
          style={{
            fontSize: `clamp(max(15px,4.7cqi), ${96 / headline.length}cqi, 10cqi)`,
          }}
        >
          {headline}
        </h1>
        {deck && <p>{deck}</p>}
      </div>
    </div>
  );
}

function Rematch({
  connected,
  youAreHost,
  youAreReady,
  youAreWatching,
  setReady,
  effectiveMode,
  players,
  startGame,
  copyResults,
  resultsCopied,
  resultsFallback,
  resultSummary,
  settings,
  updateSettings,
  humans,
}: RoomBannerProps) {
  // Connected watchers can take open seats as the new game starts.
  const canRematch =
    effectiveMode !== "classic" ||
    players.filter((player) => !isAI(player.id) && player.connected !== false)
      .length >= 2;
  const guests = humans.filter((player) => !player.isHost);
  const ready = guests.filter((player) => player.ready).length;
  return (
    <div className="result-actions">
      {youAreHost ? (
        <button
          className="lift result-rematch"
          onClick={startGame}
          disabled={!connected || !canRematch}
        >
          <Icon name="restart" /> Play again
        </button>
      ) : (
        <button
          className="lift result-rematch"
          onClick={() => setReady(!youAreReady)}
          disabled={!connected || youAreWatching}
          aria-pressed={youAreReady}
        >
          {youAreWatching ? (
            "Waiting for the host"
          ) : youAreReady ? (
            <>
              <Icon name="check" /> Ready
            </>
          ) : (
            "Ready to play"
          )}
        </button>
      )}
      <button className="lift result-copy" onClick={copyResults}>
        <Icon name={resultsCopied ? "check" : "copy"} />
        {resultsCopied ? "Copied" : "Copy results"}
      </button>
      <div className="result-links">
        <HostSettings
          settings={settings}
          youAreHost={youAreHost}
          mode={effectiveMode}
          connected={connected}
          onChange={updateSettings}
        />
        <a
          href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(resultSummary())}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-describedby="external-link-hint"
        >
          Post to X ↗
        </a>
      </div>
      {(!canRematch || guests.length > 0 || youAreWatching) && (
        <small role="status">
          {!canRematch
            ? "Invite another player to play again."
            : youAreWatching
              ? "Watching until a seat opens."
              : youAreHost
                ? `${ready} of ${guests.length} ${guests.length === 1 ? "guest" : "guests"} ready`
                : youAreReady
                  ? "Ready! The host starts the game."
                  : "Let the host know you’re ready."}
        </small>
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

function Awards({ awards, youId }: RoomBannerProps) {
  if (!awards.length) return null;
  return (
    <section className="result-honors">
      <h2>Awards</h2>
      <ul aria-label="Game awards" role="list">
        {awards.map(({ playerId, title, who, detail }) => (
          <li key={title}>
            <svg
              aria-hidden="true"
              viewBox="0 0 44 52"
              stroke="var(--print)"
              strokeWidth="2.4"
              strokeLinejoin="round"
            >
              <path
                fill="#f44a30"
                d="M13 26 6 48l10-4 5 6 2-20 3 20 5-6 9 3-9-23Z"
              />
              <circle cx="22" cy="19" r="17" fill="var(--sun)" />
              <path
                fill="#fff6df"
                d="m22 8 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z"
              />
            </svg>
            <div>
              <strong>{title}</strong> <bdi>{who}</bdi>
              {!!playerId && playerId === youId && <small> You</small>}
              <p>{detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ResultsTitle(props: RoomBannerProps) {
  const { game, resultRanked, youId } = props;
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
  const next = ranked[1];
  const margin = winner && next ? high - score(next) : 0;
  const deck =
    team || !high
      ? ""
      : `${high} ${high === 1 ? "point" : "points"}${margin ? ` · ${margin} ahead` : winner ? "" : " each"}`;

  return (
    <>
      <div className="results-title">
        <ResultPoster
          title={title}
          deck={deck}
          won={team ? team.human !== team.ai : !!winner}
        />
        <Rematch {...props} />
      </div>
      <section className="result-standings" aria-label="Final standings">
        <h2>Standings</h2>
        {team ? (
          <p className="team-score" role="status" aria-label="Team score">
            {teamScoreLine(team)}
          </p>
        ) : (
          <ol className="result-podium" role="list">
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
                  <bdi>{player.name}</bdi>
                  {player.id === youId && <small> You</small>}
                </span>
                <strong>
                  {score(player)}
                  <span className="sr-only"> points</span>
                </strong>
              </li>
            ))}
          </ol>
        )}
        <Awards {...props} />
      </section>
    </>
  );
}
