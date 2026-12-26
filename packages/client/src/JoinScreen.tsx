import { type MouseEvent, useEffect, useRef, useState } from "react";
import { AppUpdate } from "./AppUpdate";
import { ResourceLinks } from "./ResourceDialog";
import { JoinForm } from "./JoinForm";
import { DoodlePoster } from "./DoodlePoster";
import { Icon } from "./Icon";
import type { JoinProps } from "./join.types";
import "./join.css";

function focusName(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();
  document.getElementById("player-name")?.focus();
}

export function JoinScreen(props: JoinProps) {
  const [showRules, setShowRules] = useState(false);
  const [paused, setPaused] = useState(false);
  const rules = useRef<HTMLElement>(null);
  useEffect(() => {
    if (showRules) rules.current?.focus();
  }, [showRules]);
  return (
    <div className="join-page" data-invited={props.invited}>
      <header className="join-header">
        <a href="/" className="wordmark room-brand" aria-label="iguess home">
          iguess
        </a>
        <AppUpdate />
        <a
          className="join-jump"
          href="#rules"
          aria-expanded={showRules}
          aria-controls="rules"
          aria-label="How to play — quick rules"
          onClick={(event) => {
            event.preventDefault();
            if (showRules) rules.current?.focus();
            else setShowRules(true);
          }}
        >
          <svg
            viewBox="0 0 24 24"
            width="21"
            height="21"
            stroke="currentColor"
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0M9 9c0-5 9-3 6 1l-3 3v1m0 3v.3" />
          </svg>
          How to play
        </a>
      </header>
      <main className="join-layout">
        <h1
          id="join-title"
          className="join-intro"
          aria-label="Draw badly. Guess wildly."
        >
          <a
            href="#player-name"
            aria-label="Let’s play"
            title="Let’s play"
            onClick={focusName}
          />
          <DoodlePoster />
          <button
            type="button"
            className="demo-toggle"
            data-paused={paused}
            aria-label={paused ? "Resume drawing demo" : "Pause drawing demo"}
            onClick={() => setPaused(!paused)}
          >
            <Icon name={paused ? "play" : "pause"} />
          </button>
        </h1>
        <JoinForm key={props.invited ? "invite" : "fresh"} {...props} />
      </main>
      <section
        className="join-how"
        id="rules"
        ref={rules}
        data-revealed={showRules}
        tabIndex={-1}
        aria-label="The extremely short version"
      >
        <p>
          <b>Draw the word.</b>
          <span>Resemblance is appreciated.</span>
        </p>
        <p>
          <b>Guess before everyone else.</b>
          <span>Including the smug machine.</span>
        </p>
        <p>
          <b>Keep the evidence.</b>
          <span>For legal reasons: art.</span>
        </p>
        <a href="#player-name" onClick={focusName}>
          Let’s play <span aria-hidden>↗</span>
        </a>
      </section>
      <footer className="join-footer">
        <span>Made for bad artists.</span>
        <ResourceLinks />
        <a
          href="https://aidenjang.com"
          target="_blank"
          aria-describedby="external-link-hint"
          rel="noopener noreferrer"
        >
          By Aiden ↗
        </a>
        <a href="mailto:me@aidenjang.com">Help / feedback ↗</a>
      </footer>
    </div>
  );
}
