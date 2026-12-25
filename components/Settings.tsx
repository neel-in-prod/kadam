"use client";

import { useState } from "react";
import { closeScreen } from "@/lib/navigation";
import { update } from "@/lib/store";
import type { Activity, Lang, State } from "@/lib/types";
import { languageNames, messages } from "@/messages";
import { ActivityPicker } from "./ActivityPicker";
import { Heading } from "./Heading";

/** Every change is saved as it is made. */
export function Settings({ state }: { state: State }) {
  const [name, setName] = useState(state.name);
  const [noActivity, setNoActivity] = useState(false);
  const t = messages[state.lang];

  function changeName(value: string) {
    setName(value);
    if (value.trim()) update(() => ({ name: value.trim() }));
  }

  function changeActivities(activities: Activity[]) {
    setNoActivity(!activities.length);
    if (activities.length) update(() => ({ activities }));
  }

  return (
    <main className="screen">
      <Heading>{t.settings}</Heading>

      <h2 id="language">{t.language}</h2>
      <div className="grid" role="group" aria-labelledby="language">
        {(Object.keys(languageNames) as Lang[]).map((l) => (
          <button key={l} lang={l} className="choice" aria-pressed={state.lang === l} onClick={() => update(() => ({ lang: l }))}>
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
        onChange={(e) => changeName(e.target.value)}
        aria-invalid={!name.trim()}
        aria-describedby="name-error"
      />
      <p id="name-error" className="error" role="status">
        {name.trim() ? "" : t.nameError}
      </p>

      <h2>{t.activitiesTitle}</h2>
      <ActivityPicker t={t} selected={state.activities} onChange={changeActivities} />
      <p className="error" role="status">
        {noActivity ? t.activitiesError : ""}
      </p>

      <button className="primary" onClick={closeScreen}>
        {t.save}
      </button>
    </main>
  );
}
