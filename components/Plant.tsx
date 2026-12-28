import { milestones, plantGrowth } from "@/lib/progress";
import type { State } from "@/lib/types";
import { garden } from "@/messages/progress";
import styles from "./Plant.module.css";

export function Plant({ state }: { state: State }) {
  const { stage, days, remaining } = plantGrowth(state.logs);
  const t = garden[state.lang];
  const top = 79 - Math.min(stage, 5) * 11;
  return (
    <section className={styles.card}>
      <div className={styles.row}>
        <svg width="112" height="128" viewBox="0 0 112 128" aria-hidden="true">
          <circle cx="56" cy="60" r="53" fill="#edf5df" />
          <ellipse cx="56" cy="118" rx="34" ry="5" fill="#dce9cf" />
          <path d="M28 88h56l-7 26q-1 4-6 4H41q-5 0-6-4Z" fill="#b95334" />
          <rect x="24" y="82" width="64" height="12" rx="5" fill="#e98855" />
          <ellipse cx="56" cy="82" rx="30" ry="5" fill="#71402a" />
          {stage === 0 ? <ellipse cx="56" cy="78" rx="8" ry="5" fill="#e6bd77" /> : (
            <>
              <path d={`M56 82 V${top}`} stroke="#14532d" strokeWidth="4" strokeLinecap="round" />
              {Array.from({ length: Math.min(stage, 5) }, (_, i) => (
                <g key={i} transform={`translate(56 ${top + i * 11}) scale(${i % 2 ? -1 : 1} 1)`}>
                  <path d="M0 0Q5-20 29-16Q22 4 0 0" fill={i % 2 ? "#317345" : "#619538"} />
                  <path d="M0 5Q-5-12-24-9Q-18 9 0 5" fill={i % 2 ? "#82ac44" : "#27704a"} />
                </g>
              ))}
              {stage >= 6 && [[56,17],[34,38],[77,52]].map(([x,y]) => (
                <g key={x} transform={`translate(${x} ${y})`}>
                  {[0,72,144,216,288].map(a => <circle key={a} transform={`rotate(${a})`} cy="-6" r="5" fill="#f7bb31" />)}
                  <circle r="5" fill="#b95334" />
                </g>
              ))}
              {stage === 7 && <path d="M25 62a8 8 0 1 0 16 0a8 8 0 1 0-16 0M65 71a8 8 0 1 0 16 0a8 8 0 1 0-16 0" fill="#ce4930" />}
            </>
          )}
        </svg>
        <div>
          <h2>{t.title}</h2>
          <strong>{t.days(days)}</strong>
          <p>{t.next(remaining)}</p>
        </div>
      </div>
      <div className={styles.track} aria-hidden="true">
        {milestones.map(n => <span key={n} data-grown={days >= n} />)}
      </div>
      <p>{t.tip}</p>
      <p className={styles.ask}>{t.ask}</p>
    </section>
  );
}
