import type { Messages } from "@/messages";

const CHOICES = [10, 15, 20, 30, 45, 60];

type Props = { t: Messages; goal?: number; onChange: (goal: number) => void };

/** Minutes a day that complete the person's Move Ring. */
export function GoalPicker({ t, goal, onChange }: Props) {
  return (
    <div className="goals" role="group" aria-label={t.goalTitle}>
      {CHOICES.map((minutes) => (
        <button key={minutes} type="button" className="goal" aria-pressed={minutes === goal} onClick={() => onChange(minutes)}>
          {t.minutes(minutes)}
        </button>
      ))}
    </div>
  );
}
