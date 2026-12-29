"use client";

import { useEffect, useRef, useState } from "react";
import { loadLeaderboard } from "@/lib/communityClient";
import { answer, greet, type Heard, type Say, type Standing } from "@/lib/conversation";
import { openScreen } from "@/lib/navigation";
import { recordSpeech, speakAloud, stopSpeaking, wakeSound } from "@/lib/sound";
import { greetOnce, read, update } from "@/lib/store";
import type { State } from "@/lib/types";
import type { Messages } from "@/messages";
import { examples } from "@/messages/examples";
import { replyText } from "@/messages/replies";
import { Icon } from "./Icon";

type Phase = "idle" | "listening" | "thinking" | "speaking";
type Props = { state: State; today: string; t: Messages };

/** Long enough to read an example twice. */
const EXAMPLE_MS = 7000;

/** The mic: people talk to Kadam, and it adds, starts, finds or answers, then says so aloud. */
export function Voice({ state, today, t }: Props) {
  const { lang } = state;
  const [phase, setPhase] = useState<Phase>("idle");
  const [you, setYou] = useState("");
  const [kadam, setKadam] = useState("");
  const [added, setAdded] = useState<number[]>([]);
  const [example, setExample] = useState(() => Math.floor(Math.random() * examples(lang).length));
  const button = useRef<HTMLButtonElement>(null);
  const history = useRef<{ you: string; kadam: string }[]>([]);
  const lastAdded = useRef<number[]>([]);
  /** The conversation in progress. Starting another, or leaving Home, cancels it. */
  const talk = useRef({ cancel: new AbortController(), done: new AbortController() });

  useEffect(() => () => talk.current.cancel.abort(), []);

  // Another example every few seconds, except for people who asked their phone for less motion.
  useEffect(() => {
    if (phase !== "idle" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setExample((i) => i + 1), EXAMPLE_MS);
    return () => clearInterval(timer);
  }, [phase]);

  function tap() {
    if (phase === "thinking") return;
    if (phase === "listening") return talk.current.done.abort();
    wakeSound();
    stopSpeaking();
    talk.current.cancel.abort();
    void converse();
  }

  async function converse() {
    const cancel = new AbortController();
    const cancelled = () => cancel.signal.aborted;

    /** Shows and speaks a reply. */
    async function say(reply: Say) {
      // Added only here, so the name stays out of `history`, which goes to Sarvam-105B.
      const what = reply.key === "hello" ? greet("hello", read()!.name) : reply;
      setKadam(replyText(lang, what));
      setPhase("speaking");
      await speakAloud(lang, what);
    }

    talk.current = { cancel, done: new AbortController() };
    setYou("");
    setKadam("");
    setAdded([]);
    try {
      if (greetOnce(today)) await say({ key: "hello" });
      for (let listen = true, asked = false; listen && !cancelled(); asked = true) {
        const done = new AbortController();
        talk.current = { cancel, done };
        setPhase("thinking");
        const audio = await recordSpeech({
          done: done.signal,
          cancel: cancel.signal,
          onStart: () => setPhase("listening"),
          onLevel: (level) => button.current?.style.setProperty("--level", String(level)),
        });
        if (cancelled()) return;
        if (!audio && asked) break; // no answer to Kadam's question, so leave it
        setPhase("thinking");
        const heard = audio ? await understand(audio) : null;
        if (cancelled()) return;
        listen = await respond(heard ?? { text: "", intent: "silence", entries: [], activity: null, period: "today" });
      }
    } catch (error) {
      if (cancelled()) return;
      const refused = error instanceof DOMException && ["NotAllowedError", "NotFoundError"].includes(error.name);
      setKadam(refused ? t.micBlocked : error === "limit" ? t.voiceLimit : t.voiceDown);
    }
    if (!cancelled()) setPhase("idle");

    async function understand(audio: Blob): Promise<Heard> {
      const form = new FormData();
      form.set("audio", audio);
      form.set("lang", lang);
      form.set("history", JSON.stringify(history.current));
      const response = await fetch("/api/voice", {
        method: "POST",
        body: form,
        signal: AbortSignal.any([cancel.signal, AbortSignal.timeout(12_000)]),
      });
      if (response.status === 429) throw "limit";
      if (!response.ok) throw new Error("Voice failed");
      return response.json();
    }

    /** If it can't be loaded, the leaderboard still opens, and says why. */
    async function findStanding(): Promise<Standing | undefined> {
      const people = await loadLeaderboard(read()!, today).catch(() => null);
      return people ? { place: people.find((p) => p.me)?.place ?? null, count: people.length } : undefined;
    }

    /** Does what was asked and replies. True if Kadam asked something back. */
    async function respond(heard: Heard): Promise<boolean> {
      const standing = heard.intent === "leaderboard" ? await findStanding() : undefined;
      if (cancelled()) return false;
      let result: ReturnType<typeof answer>;
      update((latest) => {
        result = answer(latest, heard, lastAdded.current, today, Date.now(), standing);
        return result.change;
      });
      const { say: what, ask, open } = result!;
      lastAdded.current = result!.added;
      // Without the minutes of Kadam's own offer. Otherwise "yes" would count down from a time the person never said.
      const kadam = replyText(lang, what.key === "suggest" ? { ...what, left: 0 } : what);
      if (heard.text) history.current = [...history.current, { you: heard.text, kadam }].slice(-2);
      setYou(heard.text);
      setAdded(result!.added);
      if (open) openScreen(open);
      await say(what);
      return ask;
    }
  }

  function undo() {
    talk.current.cancel.abort();
    stopSpeaking();
    update((s) => ({ logs: s.logs.filter((l) => !added.includes(l.at)) }));
    lastAdded.current = [];
    setAdded([]);
    setKadam(replyText(lang, { key: "undone" }));
    setPhase("idle");
    button.current?.focus(); // Undo disappears
  }

  const all = examples(lang);

  return (
    <section className="voice">
      <button ref={button} className={`mic ${phase}`} aria-disabled={phase === "thinking"} onClick={tap}>
        <span className="mic-circle">
          <Icon name="mic" size={48} />
        </span>
        <span className="mic-words">
          {phase === "listening" ? t.listening : phase === "thinking" ? t.thinking : t.speak}
          {phase === "listening" || phase === "thinking" ? (
            <small>{phase === "listening" && t.tapWhenDone}</small>
          ) : (
            <small className="examples">
              {all.map((say) => <i key={say} data-say={t.speakExample(say)} />)}
              <span>{t.speakExample(all[example % all.length])}</span>
            </small>
          )}
        </span>
      </button>
      <div className="talk" role="status">
        {you && <p className="you">“{you}”</p>}
        {kadam && <p className="kadam">{kadam}</p>}
      </div>
      {added.length > 0 && (
        <button className="quiet" onClick={undo}>
          {t.undo}
        </button>
      )}
    </section>
  );
}
