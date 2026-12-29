"use client";

import type { Say } from "./conversation";
import type { Lang } from "./types";

const TICK_MS = 100;
const MAX_MS = 25_000; // Saaras takes up to 30 seconds
const PAUSE_MS = 1_500;
const NOBODY_MS = 7_000;

let context: AudioContext | undefined;
let playing: AudioBufferSourceNode | undefined;
/** Changes when speech is stopped, so a reply still loading stays silent. */
let turn = 0;

/** Phones allow sound only after a tap, so call this directly in the tap's handler. */
export function wakeSound() {
  context ??= new AudioContext();
  void context.resume();
}

export function stopSpeaking() {
  turn++;
  playing?.stop();
  playing = undefined;
}

/** Speaks a reply, and finishes when the voice does. If sound fails, the words are still on screen. */
export async function speakAloud(lang: Lang, say: Say): Promise<void> {
  stopSpeaking();
  const mine = turn;
  try {
    const query = new URLSearchParams({ lang, say: JSON.stringify(say) });
    const signal = AbortSignal.timeout(10_000);
    // Addresses are kept in server logs, so a name goes in the body.
    const response = await ("name" in say ? fetch("/api/speak", { method: "POST", body: query, signal }) : fetch(`/api/speak?${query}`, { signal }));
    if (!response.ok || !context) return;
    const source = context.createBufferSource();
    source.buffer = await context.decodeAudioData(await response.arrayBuffer());
    source.connect(context.destination);
    if (mine !== turn) return;
    playing = source;
    await new Promise((done) => {
      source.onended = done;
      source.start();
    });
  } catch {
    // Nothing to do: the reply is written on the screen.
  }
}

type Listening = {
  /** Ends the recording early and keeps it. */
  done: AbortSignal;
  /** Throws the recording away. */
  cancel: AbortSignal;
  /** The microphone is on. Until then, the first words would be lost. */
  onStart: () => void;
  /** 0 to 1, for showing that the phone hears something. */
  onLevel: (level: number) => void;
};

/** Records until the person pauses. Gives null if nobody spoke. */
export async function recordSpeech({ done, cancel, onStart, onLevel }: Listening): Promise<Blob | null> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const release = () => stream.getTracks().forEach((track) => track.stop());
  if (cancel.aborted) {
    release();
    return null;
  }
  const analyser = context!.createAnalyser();
  const input = context!.createMediaStreamSource(stream);
  input.connect(analyser);
  const samples = new Float32Array(analyser.fftSize);

  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const stopped = new Promise((resolve) => (recorder.onstop = resolve));
  recorder.start();
  onStart();

  let spoke = false;
  await new Promise<void>((finish) => {
    let elapsed = 0;
    let quiet = 0;
    let background = 0.02;
    const timer = setInterval(() => {
      elapsed += TICK_MS;
      analyser.getFloatTimeDomainData(samples);
      const loudness = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
      // Follows the background down at once and up slowly, so a fan or a road doesn't count as speech.
      background = Math.max(0.003, Math.min(loudness, background * 1.01));
      const talking = loudness > Math.max(0.01, background * 2.5);
      spoke ||= talking;
      quiet = talking ? 0 : quiet + TICK_MS;
      onLevel(Math.min(1, loudness * 6));
      if (elapsed >= MAX_MS || (spoke ? quiet >= PAUSE_MS : elapsed >= NOBODY_MS)) end();
    }, TICK_MS);
    function end() {
      clearInterval(timer);
      finish();
    }
    done.addEventListener("abort", end);
    cancel.addEventListener("abort", end);
  });

  recorder.stop();
  await stopped;
  release();
  input.disconnect();
  if (cancel.aborted || (!spoke && !done.aborted)) return null;
  return new Blob(chunks, { type: recorder.mimeType });
}
