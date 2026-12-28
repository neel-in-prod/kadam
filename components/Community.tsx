"use client";

import { useCallback, useEffect, useState } from "react";
import type { GroupCard, Ranked } from "@/lib/community";
import { refreshNear, saveNear, useNear, type Near } from "@/lib/near";
import { call, loadLeaderboard, setNews, useLive } from "@/lib/communityClient";
import { openScreen, replaceScreen } from "@/lib/navigation";
import type { State } from "@/lib/types";
import { messages } from "@/messages";
import { community, type Words } from "@/messages/community";
import { Heading } from "./Heading";
import { Icon } from "./Icon";
import { PlacePicker } from "./PlacePicker";
import { Tabs } from "./Tabs";

const load = () => call<GroupCard[]>("groups");

/** Groups to walk, play or do yoga with. Nobody needs one to use Kadam. */
export function Community({ part, state, today }: { part: "community" | "leaderboard"; state: State; today: string }) {
  const w = community[state.lang];

  return (
    <main className="screen">
      <Heading>{w.title}</Heading>
      <div className="switch by-words">
        {(["community", "leaderboard"] as const).map((p) => (
          <button key={p} aria-pressed={part === p} onClick={() => replaceScreen(p)}>
            <Icon name={p} size={28} />
            {p === "community" ? w.groups : w.leaderboard}
          </button>
        ))}
      </div>
      {part === "community" ? (
        <Groups state={state} w={w} />
      ) : (
        <Leaderboard state={state} today={today} w={w} seeGroups={() => replaceScreen("community")} />
      )}
      <Tabs current="community" t={messages[state.lang]} />
    </main>
  );
}

function Groups({ state, w }: { state: State; w: Words }) {
  const { data, trouble, refresh } = useLive(load, 15_000);

  useEffect(() => {
    if (data) setNews(data.some((g) => g.news));
  }, [data]);

  return (
    <>
      <button className="primary with-icon" onClick={() => openScreen("new-group")}>
        <Icon name="other" size={32} />
        {w.create}
      </button>
      {data ? (
        <>
          <h2>{w.yours}</h2>
          <GroupList groups={data} none={w.noneYours} w={w} />
          <h2>{w.open}</h2>
          <Nearby state={state} w={w} />
        </>
      ) : (
        <Loading trouble={trouble} w={w} retry={refresh} />
      )}
    </>
  );
}

/** Public groups within 20 km, once the person shares where they are or searches for their area. */
function Nearby({ state, w }: { state: State; w: Words }) {
  const near = useNear();
  useEffect(() => void refreshNear(), []);

  if (near === undefined) return null;
  if (near) return <NearList key={`${near.lat} ${near.lon}`} near={near} w={w} />;
  return (
    <>
      <p>{w.whyLocation}</p>
      <PlacePicker id="near-area" lang={state.lang} button={w.showNear} onPosition={saveNear} onPick={({ lat, lon, area }) => saveNear({ lat, lon, area })} />
    </>
  );
}

function NearList({ near, w }: { near: Near; w: Words }) {
  const { lat, lon } = near;
  const load = useCallback(() => call<GroupCard[]>("groups/near", { lat, lon }), [lat, lon]);
  const { data, trouble, refresh } = useLive(load, 60_000);
  return (
    <>
      <div className="chosen">
        <Icon name="location" size={28} />
        <span>{near.area ?? w.yourLocation}</span>
        <button className="quiet" onClick={() => saveNear(null)}>
          {w.change}
        </button>
      </div>
      {data ? <GroupList groups={data} none={w.noneOpen} w={w} /> : <Loading trouble={trouble} w={w} retry={refresh} />}
    </>
  );
}

function GroupList({ groups, none, w }: { groups: GroupCard[]; none: string; w: Words }) {
  if (!groups.length) return <p>{none}</p>;
  return (
    <ul className="groups">
      {groups.map((g) => (
        <li key={g.id}>
          <button className="group-card" onClick={() => openScreen(`group=${g.id}`)}>
            <Icon name={g.activity} size={48} />
            <span className="group-words">
              {g.name}
              <small>{g.km ? `${g.area} · ${w.km(g.km)}` : g.area}</small>
              <small>
                {g.status === "pending" ? w.waitingShort : g.status === "none" && g.count >= g.max ? w.full : w.count(g.count, g.max)}
              </small>
            </span>
            {g.news && <span className="dot" role="img" aria-label={w.news} />}
          </button>
        </li>
      ))}
    </ul>
  );
}

const TOP = 10;

type LeaderboardProps = { state: State; today: string; w: Words; seeGroups: () => void };

/** Everyone in this person's groups, ranked by streak. */
function Leaderboard({ state, today, w, seeGroups }: LeaderboardProps) {
  const [all, setAll] = useState(false);
  const t = messages[state.lang];
  // Sends this phone's own streak first, so a walk that just ended already counts.
  const load = useCallback(() => loadLeaderboard(state, today), [state, today]);
  const { data, trouble, refresh } = useLive(load, 15_000);

  if (!data) return <Loading trouble={trouble} w={w} retry={refresh} />;
  const me = data.find((p) => p.me);
  if (!me) {
    return (
      <div className="no-board">
        <Icon name="leaderboard" size={96} />
        <p>{w.boardEmpty}</p>
        <button className="primary" onClick={seeGroups}>
          {w.seeGroups}
        </button>
      </div>
    );
  }

  const row = (p: Ranked) => (
    <li key={p.id} className="rank" data-me={p.me || undefined}>
      <span className="place" data-top={(p.place ?? 4) < 4 || undefined}>
        {p.place}
      </span>
      <span className="rank-name">
        {p.me ? w.you : p.name}
        {me.groups.length > 1 && !p.me && <small>{p.groups.join(", ")}</small>}
      </span>
      {p.streak ? (
        <span className="rank-streak">
          {p.streak} <span className="spoken">{t.streak}</span>
          <Icon name="footprint" size={24} />
        </span>
      ) : (
        <small>{w.notStarted}</small>
      )}
    </li>
  );
  const top = all ? data : data.slice(0, TOP);

  return (
    <>
      <section className="week my-place">
        <span className="stat-top">{me.streak || <Icon name="footprint" size={56} />}</span>
        <p>
          <strong>{me.streak ? t.streak : t.noStreak}</strong>
          {data.length === 1 ? w.boardAlone : me.place && w.place(me.place, data.length)}
        </p>
      </section>
      <ol className="ranks">
        {top.map(row)}
        {!top.includes(me) && row(me)}
      </ol>
      {top.length < data.length && (
        <button className="quiet" onClick={() => setAll(true)}>
          {w.showAll}
        </button>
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
