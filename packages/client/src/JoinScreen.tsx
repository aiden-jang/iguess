import { useEffect, useRef, useState } from "react";
import { AppUpdate } from "./AppUpdate";
import { ClubFace } from "./ClubFace";
import { ResourceLinks } from "./ResourceDialog";
import { JoinForm } from "./JoinForm";
import { DoodlePoster } from "./DoodlePoster";
import type { JoinProps } from "./join.types";
import "./join.css";

export function JoinScreen(props: JoinProps) {
  const [showRules, setShowRules] = useState(false);
  const rules = useRef<HTMLElement>(null);
  useEffect(() => {
    if (showRules) rules.current?.focus();
  }, [showRules]);
  return (
    <div className="join-page" data-invited={props.invited}>
      <header className="join-header">
        <a href="/" className="wordmark" aria-label="iguess home">
          iguess
          <ClubFace />
        </a>
        <span className="join-header-note">A drawing game. Technically.</span>
        <AppUpdate />
        <a
          className="join-jump"
          href="#rules"
          aria-label="How to play — quick rules"
          onClick={(event) => {
            event.preventDefault();
            if (showRules) rules.current?.focus();
            else setShowRules(true);
          }}
        >
          How to play
        </a>
      </header>
      <main className="join-layout">
        <section className="join-intro" aria-labelledby="join-title">
          <h1 id="join-title">
            Draw badly.
            <br />
            Guess wildly.
            <svg viewBox="0 0 340 30" fill="none" aria-hidden="true">
              <path
                d="M6 19Q154-3 329 12M42 27Q210 12 310 24"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
          </h1>
          <p className="join-description">
            Your friends. A blank canvas.
            <br />
            One deeply confident machine.
          </p>
          <DoodlePoster />
          <p className="join-afterthought">
            No talent required. We checked. Loosely.
          </p>
        </section>
        <JoinForm {...props} />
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
        <a
          href="#player-name"
          onClick={(event) => {
            event.preventDefault();
            document.getElementById("player-name")?.focus();
          }}
        >
          Let’s play <span aria-hidden>↗</span>
        </a>
      </section>
      <footer className="join-footer">
        <span>Low stakes. Strong opinions.</span>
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
