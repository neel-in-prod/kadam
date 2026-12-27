"use client";

import { useRef, useState } from "react";
import { MAX_MEMBERS, MIN_MEMBERS, NAME_LENGTH } from "@/lib/community";
import { call, joinedGroups, profileOf, type Trouble } from "@/lib/communityClient";
import { closeScreen, replaceScreen } from "@/lib/navigation";
import type { Activity, State } from "@/lib/types";
import { messages } from "@/messages";
import { community } from "@/messages/community";
import { ActivityPicker } from "./ActivityPicker";
import { troubleText } from "./Community";
import { Heading } from "./Heading";
import { Icon } from "./Icon";

const clamp = (n: number) => Math.min(MAX_MEMBERS, Math.max(MIN_MEMBERS, Math.round(n) || MIN_MEMBERS));

export function NewGroup({ state, today }: { state: State; today: string }) {
  const [name, setName] = useState("");
  const [activity, setActivity] = useState<Activity>();
  const [max, setMax] = useState("20"); // text, so it can be empty while someone types
  const [open, setOpen] = useState(true);
  const [area, setArea] = useState("");
  const [problem, setProblem] = useState<Trouble | "missing">();
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLInputElement>(null);
  const t = messages[state.lang];
  const w = community[state.lang];

  async function create() {
    if (busy) return;
    if (!name.trim() || !activity || !area.trim()) {
      setProblem("missing");
      if (!name.trim()) nameRef.current?.focus();
      else if (activity) areaRef.current?.focus();
      return;
    }
    setBusy(true);
    setProblem(undefined);
    try {
      const group = { name, activity, area, max: clamp(Number(max)), public: open };
      const { id } = await call<{ id: string }>("groups", { ...group, profile: profileOf(state, today) });
      joinedGroups();
      replaceScreen(`group=${id}`);
    } catch (error) {
      setProblem(error as Trouble);
      setBusy(false);
    }
  }

  return (
    <main>
      <form
        className="screen"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <header className="top">
          <Heading>{w.create}</Heading>
          <button type="button" className="quiet back" onClick={closeScreen}>
            <Icon name="back" size={28} />
            {t.back}
          </button>
        </header>

        <h2>
          <label htmlFor="group-name">{w.name}</label>
        </h2>
        <input
          ref={nameRef}
          id="group-name"
          maxLength={NAME_LENGTH}
          placeholder={w.nameExample}
          autoComplete="off"
          enterKeyHint="done"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={problem === "missing" && !name.trim()}
        />

        <h2>{w.activity}</h2>
        <ActivityPicker t={t} selected={activity ? [activity] : []} onChange={(all) => setActivity(all.find((a) => a !== activity))} />

        <h2>
          <label htmlFor="group-area">{w.area}</label>
        </h2>
        <input
          ref={areaRef}
          id="group-area"
          maxLength={NAME_LENGTH}
          placeholder={w.areaExample}
          autoComplete="off"
          enterKeyHint="done"
          value={area}
          onChange={(e) => setArea(e.target.value)}
          aria-invalid={problem === "missing" && !area.trim()}
        />

        <h2>
          <label htmlFor="group-max">{w.max}</label>
        </h2>
        <div className="stepper">
          <button type="button" className="quiet" aria-label={w.fewer} onClick={() => setMax(String(clamp(Number(max) - 1)))}>
            −
          </button>
          <input
            id="group-max"
            inputMode="numeric"
            maxLength={2}
            autoComplete="off"
            value={max}
            onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))}
            onBlur={() => setMax(String(clamp(Number(max))))}
            aria-describedby="group-range"
          />
          <button type="button" className="quiet" aria-label={w.more} onClick={() => setMax(String(clamp(Number(max) + 1)))}>
            +
          </button>
        </div>
        <p id="group-range">{w.range}</p>

        <h2>{w.who}</h2>
        <div className="switch">
          {[true, false].map((is) => (
            <button key={String(is)} type="button" aria-pressed={open === is} onClick={() => setOpen(is)}>
              {is ? w.public : w.private}
            </button>
          ))}
        </div>
        <p>{open ? w.publicHint : w.privateHint}</p>

        <p className="notice">{w.notice}</p>
        <p className="error" role="status">
          {problem === "missing" ? w.missing : problem ? troubleText(problem, w) : ""}
        </p>
        <button className="primary" aria-disabled={busy}>
          {busy ? w.loading : w.create}
        </button>
      </form>
    </main>
  );
}
