import type { Messages } from "@/messages";

type Props = { minutes: number; goal: number; t: Messages };

export function MoveRing({ minutes, goal, t }: Props) {
  const complete = minutes >= goal;
  const text = complete ? String(minutes) : `${minutes}/${goal}`;
  return (
    <div className="stat">
      <svg className="ring" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="43" />
        {minutes > 0 && (
          <circle
            className="ring-fill"
            cx="50"
            cy="50"
            r="43"
            pathLength="100"
            strokeDasharray="100 100"
            strokeDashoffset={100 - Math.min(100, (minutes / goal) * 100)}
            transform="rotate(-90 50 50)"
          />
        )}
        {/* Drawn inside the ring, so it always fits */}
        <text x="50" y={text.length > 5 ? 55 : 58} className={text.length > 5 ? "small" : undefined}>
          {text}
        </text>
      </svg>
      <p aria-hidden="true">{complete ? t.ringComplete : t.minutesToday}</p>
      <p className="spoken" role="status">
        {complete ? t.ringDone(minutes) : t.ring(minutes, goal)}
      </p>
    </div>
  );
}
