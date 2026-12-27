"use client";

import { useEffect, useState } from "react";
import type { GroupCard } from "@/lib/community";
import { call, setNews, useLive } from "@/lib/communityClient";
import { openScreen } from "@/lib/navigation";
import type { State } from "@/lib/types";
import { messages } from "@/messages";
import { community, type Words } from "@/messages/community";
import { Heading } from "./Heading";
import { Icon } from "./Icon";
import { Tabs } from "./Tabs";

const load = () => call<{ mine: GroupCard[]; open: GroupCard[] }>("groups");

/** Groups to walk, play or do yoga with. Nobody needs one to use Kadam. */
export function Community({ state }: { state: State }) {
  const [part, setPart] = useState<"groups" | "leaderboard">("groups");
  const w = community[state.lang];

  return (
    <main className="screen">
      <Heading>{w.title}</Heading>
      <div className="switch">
        {(["groups", "leaderboard"] as const).map((p) => (
          <button key={p} aria-pressed={part === p} onClick={() => setPart(p)}>
            <Icon name={p === "groups" ? "community" : "leaderboard"} size={32} />
            {w[p]}
          </button>
        ))}
      </div>
      {part === "groups" ? (
        <Groups state={state} w={w} />
      ) : (
        <div className="soon">
          <Icon name="leaderboard" size={96} />
          <p>{w.soon}</p>
        </div>
      )}
      <Tabs current="community" t={messages[state.lang]} />
    </main>
  );
}

function Groups({ state, w }: { state: State; w: Words }) {
  const { data, trouble, refresh } = useLive(load, 15_000);

  useEffect(() => {
    if (data) setNews(data.mine.some((g) => g.news));
  }, [data]);

  const list = (groups: GroupCard[], none: string) =>
    groups.length ? (
      <ul className="groups">
        {groups.map((g) => (
          <li key={g.id}>
            <button className="group-card" onClick={() => openScreen(`group=${g.id}`)}>
              <Icon name={g.activity} size={48} />
              <span className="group-words">
                {g.name}
                <small>{g.area}</small>
                <small>
                  {g.status === "pending" ? w.waitingShort : g.status === "none" && g.count >= g.max ? w.full : w.count(g.count, g.max)}
                </small>
              </span>
              {g.news && <span className="dot" role="img" aria-label={w.news} />}
            </button>
          </li>
        ))}
      </ul>
    ) : (
      <p>{none}</p>
    );

  return (
    <>
      <button className="primary with-icon" onClick={() => openScreen("new-group")}>
        <Icon name="other" size={32} />
        {w.create}
      </button>
      {data ? (
        <>
          <h2>{w.yours}</h2>
          {list(data.mine, w.noneYours)}
          <h2>{w.open}</h2>
          {list(data.open, w.noneOpen)}
        </>
      ) : (
        <Loading trouble={trouble} w={w} retry={refresh} />
      )}
    </>
  );
}

type LoadingProps = { trouble?: keyof Words["problems"] | "offline"; w: Words; retry: () => void };

/** Shown until the first answer arrives. */
export function Loading({ trouble, w, retry }: LoadingProps) {
  return (
    <div role="status" className="voice">
      <p>{trouble ? troubleText(trouble, w) : w.loading}</p>
      {trouble && trouble !== "gone" && (
        <button className="quiet" onClick={retry}>
          {w.retry}
        </button>
      )}
    </div>
  );
}

export const troubleText = (trouble: NonNullable<LoadingProps["trouble"]>, w: Words) =>
  trouble === "offline" ? w.offline : w.problems[trouble];
