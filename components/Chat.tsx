"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { MESSAGE_LENGTH, type GroupDetails, type Message } from "@/lib/community";
import { call, useLive, type Trouble } from "@/lib/communityClient";
import { recordSpeech, stopSpeaking, wakeSound } from "@/lib/sound";
import type { Lang, State } from "@/lib/types";
import type { Words } from "@/messages/community";
import { messages as words } from "@/messages";
import { Choose, type Option } from "./Choose";
import { troubleText } from "./Community";
import { Icon } from "./Icon";

type Page = { messages: Message[]; more: boolean };
type Props = { group: GroupDetails; state: State; w: Words };

export function Chat({ group, state: { lang }, w }: Props) {
  const path = `groups/${group.id}/messages`;
  const load = useCallback(() => call<Page>(`${path}?lang=${lang}`), [path, lang]);
  const { data: newest, trouble, refresh } = useLive(load, 4000);
  const [older, setOlder] = useState<Page>();
  /** Translations that arrived after the page they belong to. */
  const [translated, setTranslated] = useState<Record<number, string>>({});
  /** Asked for, so one that failed waits for a tap instead of being asked again every few seconds. */
  const asked = useRef(new Set<number>());
  const [translating, setTranslating] = useState<number[]>([]);
  const [question, setQuestion] = useState<{ title: string; options: Option[] }>();
  const [note, setNote] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  /** Height before older messages were added above, to keep the reader's place. */
  const heightBefore = useRef(0);

  // Messages that were in an earlier newest page stay, so none disappear as new ones arrive.
  const seen = useRef(new Map<number, Message>());
  for (const m of older?.messages ?? []) if (!seen.current.has(m.id)) seen.current.set(m.id, m);
  if (newest) {
    const first = newest.messages[0]?.id ?? 0;
    const last = Math.max(0, ...[...seen.current.keys()]);
    if (seen.current.size && newest.more && first > last) seen.current.clear(); // too much was missed in between
    for (const m of newest.messages) seen.current.set(m.id, m);
  }
  const all = [...seen.current.values()].sort((a, b) => a.id - b.id);
  const more = older && all[0]?.id === older.messages[0]?.id ? older.more : newest?.more;

  const translate = useCallback(
    async (ids: number[]) => {
      ids.forEach((id) => asked.current.add(id));
      setTranslating((now) => [...now, ...ids]);
      const done = await call<Record<number, string>>(`groups/${group.id}/translate`, { ids, lang }).catch(() => ({}));
      setTranslated((now) => ({ ...now, ...done }));
      setTranslating((now) => now.filter((id) => !ids.includes(id)));
    },
    [group.id, lang],
  );

  // Only the newest messages are translated without asking.
  useEffect(() => {
    const ids = (newest?.messages ?? []).filter((m) => m.foreign && !asked.current.has(m.id)).map((m) => m.id);
    if (ids.length) void translate(ids);
  }, [newest, translate]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (heightBefore.current) {
      el.scrollTop += el.scrollHeight - heightBefore.current;
      heightBefore.current = 0;
    } else if (atEnd.current) el.scrollTop = el.scrollHeight;
  }, [all.length, translated, newest === undefined]);

  async function loadOlder() {
    const page = await call<Page>(`${path}?lang=${lang}&before=${all[0].id}`).catch(() => undefined);
    if (!page) return setNote(w.offline);
    heightBefore.current = box.current?.scrollHeight ?? 0;
    setOlder(page);
  }

  async function change(action: "delete" | "report", id: number) {
    try {
      await call(path, { action, id });
      if (action === "delete") seen.current.set(id, { ...seen.current.get(id)!, text: "", deleted: true });
      setNote(action === "report" ? w.reportSent : "");
      await refresh();
    } catch (error) {
      setNote(troubleText(error as Trouble, w));
    }
  }

  function showOptions(m: Message) {
    const options: Option[] = [];
    if (m.mine || group.admin) options.push({ label: w.deleteMessage, hint: w.deleteMessageHint, run: () => change("delete", m.id) });
    if (!m.mine) options.push({ label: w.report, hint: w.reportHint, run: () => change("report", m.id) });
    setQuestion({ title: m.mine ? w.you : m.by.name, options });
  }

  return (
    <>
      <div
        ref={box}
        className="messages"
        tabIndex={0}
        role="log"
        aria-label={w.chat}
        onScroll={({ currentTarget: el }) => (atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80)}
      >
        {more && (
          <button className="quiet older" onClick={loadOlder}>
            {w.older}
          </button>
        )}
        {all.map((m) => (
          <Bubble
            key={m.id}
            message={m}
            translation={m.translation ?? (translated[m.id] === m.text ? undefined : translated[m.id])}
            state={translating.includes(m.id) ? "busy" : m.foreign && !(m.id in translated) ? "can" : "none"}
            lang={lang}
            w={w}
            onTranslate={() => translate([m.id])}
            onOptions={() => showOptions(m)}
          />
        ))}
        {!all.length && <p className="empty">{newest ? w.empty : trouble ? troubleText(trouble, w) : w.loading}</p>}
      </div>
      <p className="error" role="status">
        {trouble && all.length ? troubleText(trouble, w) : note}
      </p>
      <Composer
        lang={lang}
        w={w}
        onSend={async (text) => {
          await call(path, { action: "send", text, lang });
          setNote("");
          atEnd.current = true;
          await refresh();
        }}
      />
      {question && <Choose {...question} cancel={w.cancel} onClose={() => setQuestion(undefined)} />}
    </>
  );
}

type BubbleProps = {
  message: Message;
  translation?: string;
  /** "can" is when only a tap translates it. */
  state: "busy" | "can" | "none";
  lang: Lang;
  w: Words;
  onTranslate: () => void;
  onOptions: () => void;
};

function Bubble({ message: m, translation, state, lang, w, onTranslate, onOptions }: BubbleProps) {
  const [original, setOriginal] = useState(false);
  const name = m.mine ? w.you : m.by.name;
  if (m.deleted) return <p className={m.mine ? "bubble mine deleted" : "bubble deleted"}>{w.deleted}</p>;
  return (
    <article className={m.mine ? "bubble mine" : "bubble"}>
      <header>
        <strong>{name}</strong>
        <time dateTime={new Date(m.at).toISOString()}>{when(m.at, lang)}</time>
        <button className="dots" aria-label={w.options(name)} onClick={onOptions}>
          <Icon name="more" size={28} />
        </button>
      </header>
      <p>{translation && !original ? translation : m.text}</p>
      {translation ? (
        <footer>
          {!original && `${w.translated} · `}
          <button onClick={() => setOriginal(!original)}>{original ? w.translation : w.original}</button>
        </footer>
      ) : state === "busy" ? (
        <footer>{w.translating}</footer>
      ) : (
        state === "can" && (
          <footer>
            <button onClick={onTranslate}>{w.translate}</button>
          </footer>
        )
      )}
    </article>
  );
}

function when(at: number, lang: Lang): string {
  const date = new Date(at);
  const today = date.toDateString() === new Date().toDateString();
  return date.toLocaleString(`${lang}-IN-u-nu-latn`, { hour: "numeric", minute: "2-digit", ...(!today && { day: "numeric", month: "short" }) });
}

/** Type or speak. Spoken words are put in the box to check first, and are never sent by themselves. */
function Composer({ lang, w, onSend }: { lang: Lang; w: Words; onSend: (text: string) => Promise<void> }) {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<"idle" | "listening" | "thinking" | "sending">("idle");
  const [hint, setHint] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const talk = useRef({ cancel: new AbortController(), done: new AbortController() });
  const t = words[lang];

  useEffect(() => () => talk.current.cancel.abort(), []);

  async function send() {
    if (phase !== "idle" || !text.trim()) return;
    setPhase("sending");
    try {
      await onSend(text);
      setText("");
      setHint("");
    } catch (error) {
      setHint(troubleText(error as Trouble, w));
    }
    setPhase("idle");
    input.current?.focus();
  }

  async function speak() {
    if (phase === "listening") return talk.current.done.abort();
    if (phase !== "idle") return;
    wakeSound();
    stopSpeaking();
    const { cancel, done } = (talk.current = { cancel: new AbortController(), done: new AbortController() });
    setHint("");
    setPhase("thinking");
    try {
      const audio = await recordSpeech({ cancel: cancel.signal, done: done.signal, onStart: () => setPhase("listening"), onLevel: () => undefined });
      if (cancel.signal.aborted) return;
      setPhase("thinking");
      const form = new FormData();
      if (audio) form.set("audio", audio);
      form.set("lang", lang);
      const said = audio ? (await call<{ text: string }>("transcribe", form)).text : "";
      if (cancel.signal.aborted) return;
      setText((now) => `${now} ${said}`.trim().slice(0, MESSAGE_LENGTH));
      setHint(said ? w.check : w.notHeard);
      if (said) input.current?.focus();
    } catch (error) {
      if (cancel.signal.aborted) return;
      const refused = error instanceof DOMException && ["NotAllowedError", "NotFoundError"].includes(error.name);
      setHint(refused ? t.micBlocked.split("।")[0].split(".")[0] : typeof error === "string" ? troubleText(error as Trouble, w) : w.problems.server);
    }
    setPhase("idle");
  }

  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <p role="status">{phase === "listening" ? `${t.listening} ${t.tapWhenDone}` : phase === "thinking" ? t.thinking : hint}</p>
      <textarea
        ref={input}
        rows={1}
        maxLength={MESSAGE_LENGTH}
        aria-label={w.write}
        placeholder={w.write}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button type="button" className={`round mic-small ${phase}`} aria-label={phase === "listening" ? t.tapWhenDone : w.speak} onClick={speak}>
        <Icon name="mic" size={36} />
      </button>
      <button className="round send" aria-label={w.send} aria-disabled={phase !== "idle" || !text.trim()}>
        <Icon name="send" size={32} />
      </button>
    </form>
  );
}
