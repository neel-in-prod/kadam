"use client";

import { useState } from "react";
import { save } from "@/lib/store";
import { DEFAULT_GOAL, weekStart } from "@/lib/streak";
import type { Activity, Lang } from "@/lib/types";
import { languageNames, messages } from "@/messages";
import { ActivityPicker } from "./ActivityPicker";
import { Heading } from "./Heading";
import { Icon } from "./Icon";

export function Setup({ today }: { today: string }) {
  const [lang, setLang] = useState<Lang | null>(null);
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [activities, setActivities] = useState<Activity[]>([]);
  const [adult, setAdult] = useState(false);
  const [error, setError] = useState("");

  if (!lang) {
    return (
      <main className="welcome">
        <Icon name="footprint" size={96} />
        <h1>Kadam</h1>
        {(["hi", "kn"] as const).map((l) => (
          <button
            key={l}
            lang={l}
            className="primary"
            onClick={() => {
              document.documentElement.lang = l;
              setLang(l);
            }}
          >
            {languageNames[l]}
          </button>
        ))}
      </main>
    );
  }

  const t = messages[lang];
  const problem = [!name.trim() && t.nameError, !activities.length && t.activitiesError, !adult && t.adultError][step];

  function next() {
    if (problem) return setError(problem);
    setError("");
    if (step < 2) return setStep(step + 1);
    save({
      lang: lang!,
      name: name.trim(),
      activities,
      goals: [{ weekStart: weekStart(today), days: DEFAULT_GOAL }],
      logs: [],
    });
  }

  function back() {
    setError("");
    if (step === 0) setLang(null);
    else setStep(step - 1);
  }

  return (
    <main>
      <form
        className="screen"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          next();
        }}
      >
        <button type="button" className="quiet" onClick={back}>
          {t.back}
        </button>

        {step === 0 && (
          <>
            <Heading key="name">
              <label htmlFor="name">{t.nameTitle}</label>
            </Heading>
            <input
              id="name"
              name="name"
              autoComplete="given-name"
              enterKeyHint="next"
              maxLength={30}
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={!!error}
              aria-describedby="error"
            />
          </>
        )}

        {step === 1 && (
          <>
            <Heading key="activities">{t.activitiesTitle}</Heading>
            <p>{t.activitiesHint}</p>
            <ActivityPicker t={t} selected={activities} onChange={setActivities} />
          </>
        )}

        {step === 2 && (
          <>
            <Heading key="safety">{t.safetyTitle}</Heading>
            <p className="note">{t.safety}</p>
            <p className="note">{t.privacy}</p>
            <label className="check">
              <input
                type="checkbox"
                checked={adult}
                onChange={(e) => setAdult(e.target.checked)}
                aria-describedby="error"
              />
              {t.adult}
            </label>
          </>
        )}

        <p id="error" className="error" role="status">
          {error && problem ? error : ""}
        </p>
        <button className="primary bottom">{step === 2 ? t.start : t.next}</button>
      </form>
    </main>
  );
}
