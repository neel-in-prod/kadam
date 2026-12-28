import { useState } from "react";
import { MAX_GOAL } from "@/lib/types";
import type { Messages } from "@/messages";

const CHOICES = [10, 15, 20, 30, 45, 60];
const MIN_MORE = 61;

type ButtonsProps = { t: Messages; label: string; picked?: number; onPick: (minutes: number) => void; also?: number; children?: React.ReactNode };

/** The usual numbers of minutes. `also` adds one that isn't among them. */
export function MinuteButtons({ t, label, picked, onPick, also, children }: ButtonsProps) {
  const choices = also && !CHOICES.includes(also) ? [...CHOICES, also] : CHOICES;
  return (
    <div className="goals" role="group" aria-label={label}>
      {choices.map((minutes) => (
        <button key={minutes} type="button" className="goal" aria-pressed={picked === undefined ? undefined : minutes === picked} onClick={() => onPick(minutes)}>
          {t.minutes(minutes)}
        </button>
      ))}
      {children}
    </div>
  );
}

type Props = { t: Messages; goal?: number; onChange: (goal: number) => void };

/** Minutes a day that complete the person's Move Ring. */
export function GoalPicker({ t, goal = 0, onChange }: Props) {
  const more = goal > 60;
  return (
    <>
      <MinuteButtons t={t} label={t.goalTitle} picked={goal} onPick={onChange}>
        <button type="button" className="goal goal-more" aria-pressed={more} onClick={() => more || onChange(90)}>
          {t.goalMore}
        </button>
      </MinuteButtons>
      {more && <MoreMinutes t={t} goal={goal} onChange={onChange} />}
    </>
  );
}

function MoreMinutes({ t, goal, onChange }: Required<Props>) {
  const [text, setText] = useState(String(goal));

  const fit = (minutes: number) => Math.min(MAX_GOAL, Math.max(MIN_MORE, minutes));

  function set(minutes: number) {
    const fits = fit(minutes);
    setText(String(fits));
    onChange(fits);
  }

  function type(value: string) {
    const digits = value.replace(/\D/g, "");
    setText(digits);
    if (Number(digits) >= MIN_MORE && Number(digits) <= MAX_GOAL) onChange(Number(digits));
  }

  return (
    <>
      <div className="stepper">
        <button type="button" className="quiet" aria-label={t.minutes(fit(goal - 5))} aria-disabled={goal <= MIN_MORE} onClick={() => set(goal - 5)}>
          −
        </button>
        <input
          inputMode="numeric"
          maxLength={3}
          autoComplete="off"
          aria-label={t.goalTitle}
          aria-describedby="goal-range"
          value={text}
          onChange={(e) => type(e.target.value)}
          onBlur={() => set(Number(text) || goal)}
        />
        <button type="button" className="quiet" aria-label={t.minutes(fit(goal + 5))} aria-disabled={goal >= MAX_GOAL} onClick={() => set(goal + 5)}>
          +
        </button>
      </div>
      <p id="goal-range">{t.goalRange}</p>
    </>
  );
}
