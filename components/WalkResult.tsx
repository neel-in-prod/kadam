"use client";

import { useRef } from "react";
import { update } from "@/lib/store";
import type { Log, State } from "@/lib/types";
import { messages } from "@/messages";
import { estimated, garden } from "@/messages/progress";
import { Heading } from "./Heading";
import { Icon } from "./Icon";
import { DOUBLE_TAP_MS } from "./Today";

/** Steps, minutes and pace, after a walk with counted steps. */
export function WalkResult({ state, log }: { state: State; log: Log }) {
  const t = messages[state.lang];
  const openedAt = useRef(Date.now()); // Finish may have been double-tapped, and Done takes its place

  function close() {
    if (Date.now() - openedAt.current >= DOUBLE_TAP_MS) update(() => ({ result: undefined }));
  }

  return (
    <main className="screen">
      <Heading>{t.wellDone(state.name)}</Heading>
      <div className="result">
        <Icon name="walk" size={96} />
        <p>
          <strong>{t.number(log.steps!)}</strong> {t.stepsWord(log.steps!)}
        </p>
        <p>
          <strong>{log.minutes}</strong> {t.minutesWord(log.minutes)}
        </p>
        {log.pace !== undefined && <p>{estimated(state.lang, log.steps!)}</p>}
        {log.pace !== undefined && (
          <p>
            <strong>{log.pace}</strong> {t.paceWord}
          </p>
        )}
      </div>
      <p className="hint">{log.pace === undefined ? t.stepsMissing : garden[state.lang].estimate}</p>
      <button className="primary bottom" onClick={close}>
        {t.done}
      </button>
    </main>
  );
}
