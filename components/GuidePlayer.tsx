"use client";

import { useRef, useState } from "react";
import type { Guide } from "@/lib/guides";
import { closeScreen } from "@/lib/navigation";
import { stopSpeaking } from "@/lib/sound";
import { update } from "@/lib/store";
import { addLog, minutesOn } from "@/lib/streak";
import type { State } from "@/lib/types";
import { messages } from "@/messages";
import { Heading } from "./Heading";
import { Icon } from "./Icon";
import { MoveRing } from "./MoveRing";
import { DOUBLE_TAP_MS } from "./Today";

/** Plays one guided video. Finishing it adds the minutes, like any other activity. */
export function GuidePlayer({ guide, state, today }: { guide: Guide; state: State; today: string }) {
  const [phase, setPhase] = useState<"ready" | "started" | "done">("ready");
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [added, setAdded] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const changedAt = useRef(0);
  /** Seconds watched before each "Start again". */
  const watched = useRef(0);
  const leaving = useRef(false);
  const t = messages[state.lang];

  /** Runs one change and ignores the second half of a double tap. */
  function once(change: () => void) {
    if (Date.now() - changedAt.current < DOUBLE_TAP_MS) return;
    changedAt.current = Date.now();
    change();
  }

  /** Works at any moment, but a double tap must not go back twice, to Home. */
  function goBack() {
    if (leaving.current) return;
    leaving.current = true;
    closeScreen();
  }

  function play() {
    stopSpeaking(); // Kadam may still be answering
    setFailed(false);
    setPhase("started");
    video.current!.play().catch((error: DOMException) => {
      if (error.name !== "AbortError") setFailed(true); // paused before it could begin
    });
  }

  function again() {
    if (phase === "started") watched.current += video.current!.currentTime;
    video.current!.currentTime = 0;
    play();
    main.current?.focus(); // this button may move
  }

  function finish() {
    const seconds = watched.current + video.current!.currentTime;
    const minutes = Math.max(1, Math.round(seconds / 60));
    watched.current = 0;
    changedAt.current = Date.now(); // the video can end just as someone taps
    video.current!.pause();
    update((s) => ({ logs: addLog(s.logs, { at: Date.now(), activity: guide.activity, date: today, minutes }, today) }));
    setAdded(minutes);
    setPhase("done");
    main.current?.focus();
  }

  return (
    <main className="screen">
      <header className="top">
        <Heading>{guide.name[state.lang]}</Heading>
        <button className="quiet back" onClick={goBack}>
          <Icon name="back" size={28} />
          {t.back}
        </button>
      </header>
      <video
        ref={video}
        className="guide-video"
        src={`/guides/${guide.id}/${state.lang}.mp4`}
        poster={`/guides/${guide.id}/poster.jpg`}
        width={720}
        height={720}
        preload="none"
        playsInline
        aria-label={guide.name[state.lang]}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={finish}
        onError={() => setFailed(true)}
      />
      {phase === "ready" && <p className="terms">{t.safety}</p>}
      <p className="error" role="status">
        {failed ? t.videoError : ""}
      </p>
      {phase === "done" && (
        <div className="guide-done">
          <p role="status">
            <Icon name="check" size={36} />
            {t.activity[guide.activity]}, {t.minutes(added)}
          </p>
          <MoveRing minutes={minutesOn(state.logs, today)} goal={state.goal} t={t} />
        </div>
      )}
      {/* One button throughout, so focus stays on it */}
      <button
        ref={main}
        className={phase === "started" ? "quiet pause" : "primary"}
        onClick={() => once(phase === "done" ? closeScreen : playing ? () => video.current!.pause() : play)}
      >
        {phase === "started" && <Icon name={playing ? "pause" : "play"} size={32} />}
        {phase === "ready" ? t.start : phase === "done" ? t.save : playing ? t.pause : t.resume}
      </button>
      {phase !== "ready" && (
        <button className="quiet pause" onClick={() => once(again)}>
          <Icon name="replay" size={32} />
          {t.again}
        </button>
      )}
      {phase === "started" && (
        <button className="primary" onClick={() => once(finish)}>
          {t.finish}
        </button>
      )}
    </main>
  );
}
