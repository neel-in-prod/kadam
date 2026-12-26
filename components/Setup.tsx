"use client";

import { useEffect, useRef, useState } from "react";
import { speakAloud, wakeSound } from "@/lib/sound";
import { clearDraft, greetOnce, readDraft, save, saveDraft, type Draft } from "@/lib/store";
import { todayInIndia } from "@/lib/streak";
import type { Lang } from "@/lib/types";
import { languageNames, messages } from "@/messages";
import { ActivityPicker } from "./ActivityPicker";
import { GoalPicker } from "./GoalPicker";

export function Setup() {
  const [draft, setDraft] = useState<Draft>(readDraft);
  const [submitted, setSubmitted] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const activitiesRef = useRef<HTMLHeadingElement>(null);
  const goalRef = useRef<HTMLHeadingElement>(null);
  const { lang, name, activities, goal } = draft;
  const t = messages[lang];
  const nameMissing = !name.trim();

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  function change(part: Partial<Draft>) {
    const next = { ...draft, ...part };
    setDraft(next);
    saveDraft(next);
  }

  function start() {
    setSubmitted(true);
    if (nameMissing) return nameRef.current?.focus();
    if (!activities.length) return activitiesRef.current?.focus();
    if (!goal) return goalRef.current?.focus();
    save({
      lang,
      name: name.trim(),
      activities,
      goal,
      logs: [],
    });
    clearDraft();
    greetOnce(todayInIndia());
    wakeSound();
    void speakAloud(lang, { key: "welcome" });
  }

  return (
    <main>
      <form
        className="screen"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          start();
        }}
      >
        <h1>Kadam</h1>

        {/* Shown in every language, so it can be found before choosing one. */}
        <label htmlFor="language">Language · भाषा · ಭಾಷೆ</label>
        <select id="language" value={lang} onChange={(e) => change({ lang: e.target.value as Lang })}>
          {Object.entries(languageNames).map(([code, label]) => (
            <option key={code} value={code} lang={code}>
              {label}
            </option>
          ))}
        </select>

        <h2>
          <label htmlFor="name">{t.nameTitle}</label>
        </h2>
        <input
          ref={nameRef}
          id="name"
          name="name"
          autoComplete="given-name"
          enterKeyHint="done"
          maxLength={30}
          value={name}
          onChange={(e) => change({ name: e.target.value })}
          aria-invalid={submitted && nameMissing}
          aria-describedby="name-error"
        />
        <p id="name-error" className="error" role="status">
          {submitted && nameMissing ? t.nameError : ""}
        </p>

        <h2 ref={activitiesRef} tabIndex={-1}>
          {t.activitiesTitle}
        </h2>
        <p>{t.activitiesHint}</p>
        <ActivityPicker t={t} selected={activities} onChange={(a) => change({ activities: a })} />
        <p className="error" role="status">
          {submitted && !activities.length ? t.activitiesError : ""}
        </p>

        <h2 ref={goalRef} tabIndex={-1}>
          {t.goalTitle}
        </h2>
        <p>{t.goalHint}</p>
        <GoalPicker t={t} goal={goal} onChange={(g) => change({ goal: g })} />
        <p className="error" role="status">
          {submitted && !goal ? t.goalError : ""}
        </p>

        <button className="primary">{t.start}</button>

        <footer className="terms">
          <p>{t.adult}</p>
          <p>{t.safety}</p>
          <p>{t.privacy}</p>
        </footer>
      </form>
    </main>
  );
}
