import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PlayerInfo } from "@iguess/shared";
import { resultsText, scoreLine, type Standings } from "./share";
import { copyText, inviteLink } from "./roomLinks";
import { getStreak } from "./playerStats";
import type { GalleryShot } from "./EndScreen";
import { useRoomInvite } from "./useRoomInvite";
import type { Award } from "@iguess/shared/awards";
import { drawingFilename } from "./downloadName";
import { renderEvidencePng } from "./evidenceCard";

type Props = {
  room: string;
  ended: boolean;
  effectiveMode: string;
  modeLabel: string;
  standings: Standings;
  gallery: GalleryShot[];
  awards: Award[];
  players: PlayerInfo[];
  showToast: (message: string) => void;
};
export function useRoomSharing({
  room,
  ended,
  effectiveMode,
  modeLabel,
  standings,
  gallery,
  awards,
  players,
  showToast,
}: Props) {
  const invite = useRoomInvite(room, effectiveMode, modeLabel);
  const [resultsCopied, setResultsCopied] = useState(false);
  const [resultsFallback, setResultsFallback] = useState("");
  const lifetime = useRef(0);
  useEffect(() => {
    if (!ended) setResultsFallback("");
  }, [ended]);
  useLayoutEffect(() => {
    lifetime.current += 1;
    return () => {
      lifetime.current += 1;
    };
  }, []);
  useEffect(() => {
    if (!resultsCopied) return;
    const timer = setTimeout(() => setResultsCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [resultsCopied]);
  const prepareEvidence = async (selected?: GalleryShot[]) => {
    const items = (selected ?? gallery).map((item) => ({
      ...item,
      artist: item.artist ?? players.find((p) => p.id === item.drawerId)?.name,
    }));
    // A hand-picked print only credits the selected drawings.
    const blob = await renderEvidencePng(
      items,
      selected ? "" : scoreLine(standings),
      selected ? [] : awards,
    );
    return new File([blob], drawingFilename("evidence", ""), {
      type: "image/png",
    });
  };

  const resultSummary = (): string =>
    resultsText(standings, {
      modeLabel: modeLabel,
      inviteUrl: inviteLink(room, effectiveMode),
      streak: getStreak(),
    });

  const copyResults = async () => {
    const owner = lifetime.current;
    const summary = resultSummary();
    const ok = await copyText(summary);
    if (owner !== lifetime.current) return;
    if (ok) {
      setResultsFallback("");
      setResultsCopied(true);
    } else {
      setResultsFallback(summary);
      showToast("Couldn’t copy the results. Select the summary to copy it.");
    }
  };

  return {
    ...invite,
    resultsCopied,
    resultsFallback,
    copyResults,
    prepareEvidence,
    resultSummary,
  };
}
