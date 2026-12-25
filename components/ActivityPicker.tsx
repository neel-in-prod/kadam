import { ACTIVITIES, type Activity } from "@/lib/types";
import type { Messages } from "@/messages";
import { Icon } from "./Icon";

type Props = { t: Messages; selected: Activity[]; onChange: (selected: Activity[]) => void };

export function ActivityPicker({ t, selected, onChange }: Props) {
  return (
    <div className="grid">
      {ACTIVITIES.map((a) => {
        const on = selected.includes(a);
        return (
          <button
            key={a}
            type="button"
            className="pick"
            aria-pressed={on}
            onClick={() => onChange(ACTIVITIES.filter((x) => (x === a ? !on : selected.includes(x))))}
          >
            <Icon name={a} size={56} />
            {t.activity[a]}
            <span className="pick-mark">{on && <Icon name="check" size={24} />}</span>
          </button>
        );
      })}
    </div>
  );
}
