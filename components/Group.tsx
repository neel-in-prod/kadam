"use client";

import { useCallback, useState } from "react";
import type { GroupAction, GroupDetails, Person } from "@/lib/community";
import { call, joinedGroups, profileOf, useLive, type Trouble } from "@/lib/communityClient";
import { closeScreen } from "@/lib/navigation";
import type { State } from "@/lib/types";
import { messages } from "@/messages";
import { community, type Words } from "@/messages/community";
import { Chat } from "./Chat";
import { Choose, type Option } from "./Choose";
import { Loading, troubleText } from "./Community";
import { Heading } from "./Heading";
import { Icon } from "./Icon";

type Question = { title: string; options: Option[] };

/** One group. `id` is its ID, or the token from a shared link. People who aren't in it see only what it is about. */
export function Group({ id, state, today }: { id: string; state: State; today: string }) {
  const load = useCallback(() => call<GroupDetails>(`groups/${id}`), [id]);
  const { data: group, trouble, refresh } = useLive(load, 10_000);
  const [part, setPart] = useState<"chat" | "members">("chat");
  const [problem, setProblem] = useState<Trouble>();
  const [busy, setBusy] = useState(false);
  const t = messages[state.lang];
  const w = community[state.lang];
  const gone = trouble === "gone"; // deleted, or this person was removed

  async function act(action: GroupAction, person?: string) {
    if (busy) return;
    setBusy(true);
    setProblem(undefined);
    try {
      await call(`groups/${id}`, { action, person, ...(action === "ask" && { profile: profileOf(state, today) }) });
      if (action === "ask") joinedGroups();
      if (action === "delete" || (action === "leave" && group?.status === "member")) return closeScreen();
    } catch (error) {
      setProblem(error as Trouble);
    }
    await refresh();
    setBusy(false);
  }

  const waiting = group?.admin ? group.admin.requests.length + group.admin.reports.length : 0;
  const inside = group?.status === "member" && !gone;

  return (
    <main className={inside && part === "chat" ? "screen chat-screen" : "screen"}>
      <header className="top">
        <div>
          <Heading>{group && !gone ? group.name : w.groups}</Heading>
          {group && !gone && (
            <p className="group-about">
              <Icon name={group.activity} size={24} />
              {t.activity[group.activity]} · {group.area} · {w.count(group.count, group.max)}
            </p>
          )}
        </div>
        <button className="quiet back" onClick={closeScreen}>
          <Icon name="back" size={28} />
          {t.back}
        </button>
      </header>

      {!group || gone ? (
        <Loading trouble={trouble} w={w} retry={refresh} />
      ) : !inside ? (
        <Preview group={group} w={w} busy={busy} act={act} />
      ) : (
        <>
          <div className="switch">
            {(["chat", "members"] as const).map((p) => (
              <button key={p} aria-pressed={part === p} onClick={() => setPart(p)}>
                {w[p]}
                {p === "members" && waiting > 0 && <span className="badge">{waiting}</span>}
              </button>
            ))}
          </div>
          {part === "chat" ? <Chat group={group} state={state} w={w} /> : <Members group={group} w={w} act={act} refresh={refresh} />}
        </>
      )}
      <p className="error" role="status">
        {problem ? troubleText(problem, w) : ""}
      </p>
    </main>
  );
}

type Act = (action: GroupAction, person?: string) => Promise<void>;

function Preview({ group, w, busy, act }: { group: GroupDetails; w: Words; busy: boolean; act: Act }) {
  if (group.status === "blocked") return <p>{w.problems.blocked}</p>;
  if (group.status === "pending") {
    return (
      <>
        <p className="notice" role="status">
          <strong>{w.waiting}</strong>
        </p>
        <button className="quiet" onClick={() => act("leave")}>
          {w.cancelAsk}
        </button>
      </>
    );
  }
  if (group.count >= group.max) return <p>{w.problems.full}</p>;
  return (
    <>
      <p className="notice">{w.notice}</p>
      <button className="primary" aria-disabled={busy} onClick={() => act("ask")}>
        {w.ask}
      </button>
    </>
  );
}

type MembersProps = { group: GroupDetails; w: Words; act: Act; refresh: () => Promise<void> };

/** Who is in the group, and for the admin, everything that needs a decision. */
function Members({ group, w, act, refresh }: MembersProps) {
  const [question, setQuestion] = useState<Question>();
  const [copied, setCopied] = useState(false);
  const { members = [], admin } = group;

  async function share(invite: string) {
    const url = `${location.origin}/#join=${invite}`;
    if (navigator.share) return navigator.share({ text: w.invite(group.name), url }).catch(() => undefined); // closing the menu is fine
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  async function judge(id: number, action: "delete" | "keep") {
    await call(`groups/${group.id}/messages`, { action, id }).catch(() => undefined);
    await refresh();
  }

  const manage = ({ id, name }: Person) =>
    setQuestion({
      title: name,
      options: [
        { label: w.makeAdmin, hint: w.makeAdminHint, run: () => act("handover", id) },
        { label: w.remove, hint: w.removeHint, run: () => act("remove", id) },
        { label: w.block, hint: w.blockHint, run: () => act("block", id) },
      ],
    });

  return (
    <>
      {admin && (
        <>
          <button className="primary with-icon" onClick={() => share(admin.invite)}>
            <Icon name="share" size={28} />
            {w.share}
          </button>
          <p className="error" role="status">
            {copied ? w.copied : ""}
          </p>
          {admin.requests.length > 0 && (
            <section className="people">
              <h2>{w.requests}</h2>
              {admin.requests.map((p) => (
                <div key={p.id} className="person">
                  <strong>{p.name}</strong>
                  <div className="two">
                    <button className="primary" onClick={() => act("accept", p.id)} aria-label={`${w.accept}, ${p.name}`}>
                      {w.accept}
                    </button>
                    <button className="quiet" onClick={() => act("decline", p.id)} aria-label={`${w.decline}, ${p.name}`}>
                      {w.decline}
                    </button>
                  </div>
                </div>
              ))}
            </section>
          )}
          {admin.reports.length > 0 && (
            <section className="people">
              <h2>{w.reported}</h2>
              {admin.reports.map((r) => (
                <div key={r.id} className="person">
                  <strong>{r.by.name}</strong>
                  <p>{r.text}</p>
                  <div className="two">
                    <button className="quiet" onClick={() => judge(r.id, "delete")}>
                      {w.deleteMessage}
                    </button>
                    <button className="quiet" onClick={() => judge(r.id, "keep")}>
                      {w.keep}
                    </button>
                  </div>
                </div>
              ))}
            </section>
          )}
        </>
      )}

      <section className="people">
        <h2>{w.members}</h2>
        <ul>
          {members.map((m) => (
            <li key={m.id} className="person member">
              <div>
                <strong>
                  {m.name}
                  {m.me && ` (${w.you})`}
                </strong>
                {m.admin && <span className="tag">{w.admin}</span>}
                <p>{w.minutes(m.minutes, m.goal)}</p>
                <span className="bar" aria-hidden="true">
                  <span style={{ width: `${Math.min(100, (100 * m.minutes) / m.goal)}%` }} />
                </span>
              </div>
              {admin && !m.me && (
                <button className="dots" aria-label={w.manage(m.name)} onClick={() => manage(m)}>
                  <Icon name="more" size={32} />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {admin && admin.blocked.length > 0 && (
        <section className="people">
          <h2>{w.blocked}</h2>
          {admin.blocked.map((p) => (
            <div key={p.id} className="person">
              <strong>{p.name}</strong>
              <button className="quiet" onClick={() => act("unblock", p.id)} aria-label={`${w.unblock}, ${p.name}`}>
                {w.unblock}
              </button>
            </div>
          ))}
        </section>
      )}

      {admin ? (
        <>
          <p>{w.adminLeave}</p>
          <button
            className="quiet"
            onClick={() => setQuestion({ title: w.deleteSure, options: [{ label: w.deleteGroup, run: () => act("delete") }] })}
          >
            {w.deleteGroup}
          </button>
        </>
      ) : (
        <button className="quiet" onClick={() => setQuestion({ title: w.leaveSure, options: [{ label: w.leave, run: () => act("leave") }] })}>
          {w.leave}
        </button>
      )}
      {question && <Choose {...question} cancel={w.cancel} onClose={() => setQuestion(undefined)} />}
    </>
  );
}
