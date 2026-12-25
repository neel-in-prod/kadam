"use client";

import { useState } from "react";
import { update } from "@/lib/store";
import { changeGoal, goalFor, MAX_GOAL, MIN_GOAL, weekStart, addDays } from "@/lib/streak";
import type { Lang, State } from "@/lib/types";
import { languageNames, messages } from "@/messages";
import { ActivityPicker } from "./ActivityPicker";
import { Heading } from "./Heading";

type Props = { state: State; today: string; onClose: () => void };

export function Settings({ state, today, onClose }: Props) {
  const savedGoal = goalFor(state.goals, addDays(weekStart(today), 7));
  const [lang, setLang] = useState<Lang>(state.lang);
  const [name, setName] = useState(state.name);
  const [activities, setActivities] = useState(state.activities);
  const [goal, setGoal] = useState(savedGoal);
  const [error, setError] = useState("");
  const t = messages[lang];

  function submit() {
    if (!name.trim()) return setError(t.nameError);
    if (!activities.length) return setError(t.activitiesError);
    update((s) => ({
      lang,
      name: name.trim(),
      activities,
      goals: goal === savedGoal ? s.goals : changeGoal(s.goals, today, goal),
    }));
    onClose();
  }

  return (
    <main>
      <form
        className="screen"
        lang={lang}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <button type="button" className="quiet" onClick={onClose}>
          {t.back}
        </button>
        <Heading>{t.settings}</Heading>

        <h2 id="language">{t.language}</h2>
        <div className="grid" role="group" aria-labelledby="language">
          {(["hi", "kn"] as const).map((l) => (
            <button key={l} type="button" lang={l} className="choice" aria-pressed={lang === l} onClick={() => setLang(l)}>
              {languageNames[l]}
            </button>
          ))}
        </div>

        <h2>
          <label htmlFor="name">{t.name}</label>
        </h2>
        <input
          id="name"
          name="name"
          autoComplete="given-name"
          maxLength={30}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <h2>{t.activitiesTitle}</h2>
        <ActivityPicker t={t} selected={activities} onChange={setActivities} />

        <h2>{t.goal}</h2>
        <div className="stepper">
          <button type="button" aria-label={t.fewer} onClick={() => setGoal(Math.max(MIN_GOAL, goal - 1))}>
            −
          </button>
          <output aria-live="polite">{goal}</output>
          <button type="button" aria-label={t.more} onClick={() => setGoal(Math.min(MAX_GOAL, goal + 1))}>
            +
          </button>
        </div>
        <p>{t.goalNote}</p>

        <p className="error" role="status">
          {error}
        </p>
        <button className="primary">{t.save}</button>
      </form>
    </main>
  );
}
