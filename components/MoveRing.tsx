import { RING_MINUTES } from "@/lib/streak";
import type { Messages } from "@/messages";

export function MoveRing({ minutes, t }: { minutes: number; t: Messages }) {
  return (
    <div className="ring">
      <svg viewBox="0 0 100 100" width="88" height="88" aria-hidden="true">
        <circle cx="50" cy="50" r="42" />
        {minutes > 0 && (
          <circle
            className="ring-fill"
            cx="50"
            cy="50"
            r="42"
            pathLength="100"
            strokeDasharray="100 100"
            strokeDashoffset={100 - Math.min(100, (minutes / RING_MINUTES) * 100)}
          />
        )}
      </svg>
      <p role="status">{minutes >= RING_MINUTES ? t.ringDone(minutes) : t.ring(minutes)}</p>
    </div>
  );
}
