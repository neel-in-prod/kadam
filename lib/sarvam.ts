import { SarvamAIClient, SarvamAIError } from "sarvamai";
import { asksForLeaderboard, INTENTS, isDoingNow, PARTS, PERIODS, type Entry, type Heard, type Part } from "./conversation";
import { GUIDES } from "./guides";
import { ACTIVITIES, type Activity, type Lang } from "./types";

// Server only. The key must never reach the browser.
let client: SarvamAIClient | undefined;
const sarvam = () => (client ??= new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY }));
const LIMITS = { timeoutInSeconds: 5, maxRetries: 1 };

const LANGUAGE = { en: "en-IN", hi: "hi-IN", kn: "kn-IN" } as const;
const VOICE = { en: "aparna_en_companion", hi: "roopa_hi_companion", kn: "suchitra_kn_narration" } as const;

export type Turn = { you: string; kadam: string };

/** Saaras: speech to text. */
export async function listen(audio: Blob, lang: Lang): Promise<string> {
  // Browsers say "audio/webm;codecs=opus", and Sarvam accepts only "audio/webm".
  const file = audio.slice(0, audio.size, audio.type.split(";")[0]);
  const heard = await sarvam().speechToText.transcribe(
    { file, model: "saaras:v4", language_code: LANGUAGE[lang] },
    LIMITS,
  );
  return heard.transcript.trim();
}

/** Bulbul: text to speech, as MP3. */
export async function speak(text: string, lang: Lang): Promise<Buffer> {
  const speech = await sarvam().textToSpeech.convert(
    {
      text,
      language_code: LANGUAGE[lang],
      model: "bulbul:v4-pro",
      speaker: VOICE[lang],
      pace: 0.95,
      output_audio_codec: "mp3",
    },
    LIMITS,
  );
  return Buffer.from(speech.audios[0], "base64");
}

/** Mayura: one chat message into the reader's language. The colloquial modes mix in English words, so this uses formal. */
export async function translate(text: string, lang: Lang): Promise<string> {
  const result = await sarvam().text.translate(
    { input: text, source_language_code: "auto", target_language_code: LANGUAGE[lang], model: "mayura:v1", mode: "formal" },
    LIMITS,
  );
  return result.translated_text.trim();
}

const SYSTEM = `You sort one spoken sentence for Kadam, an activity diary app used by older people in India. They speak Hindi, Kannada or English. Never answer them. Reply only with JSON.

unwell: true if they mention pain, injury, illness, dizziness, breathlessness, medicine or feeling bad in the body, anywhere in the sentence, even if they mostly talk about an activity. Else false.

intent, choose one:
- log: they say they DID an activity (walked, yoga, played, cycled, farm work, house work). Fill entries.
- correct: they fix what Kadam just added, or answer Kadam's question about how many minutes. Fill entries with the corrected activity. If they change only the activity, repeat the minutes Kadam said. If they change only the minutes, repeat the activity.
- undo: they want the thing just added removed.
- start: they are ABOUT to do an activity or want the timer. Also when they agree after Kadam offers to start the timer: "yes" or "okay" is start with the activity Kadam offered. Fill one entry. Its minutes are how long they say they will do it, else null. "I am doing yoga for 10 minutes" is start with 10. "I did yoga for 10 minutes" is log.
- time: ask how much or how long they have done. Set period, and activity if they name one.
- days: ask how many days, or about their streak.
- progress: a question about walking distance, how far they walked, or an activity progress summary. Examples: "How far did I walk this week?", "आज कितनी दूरी चली?", "ಈ ವಾರ ನನ್ನ ಪ್ರಗತಿ ಹೇಗಿದೆ?". No entries. Reporting a completed activity is still log.
- steps: a question about how many steps they have walked. If they tell you a number of steps they did, that is log with activity walk and minutes null.
- suggest: ask what they should do or which exercise to do, also for a part of the body.
- yesterday_screen: want the page for adding yesterday's activity, without saying what they did.
- settings_screen: want to change their name, list of activities or daily goal, also when they say how many minutes the goal should be.
- videos: want to see a video or learn how to do yoga or an exercise.
- groups: want people or a group to join.
- rest: say they did nothing or could not do it.
- health: unwell is true, or they ask if something is safe.
- hello: only greet.
- no: refuse Kadam's offer, say goodbye or thank you. Never for "yes".
- help: anything else.

entries: one per activity, only for log, correct and start, else [].
- activity: walk, yoga, badminton, table_tennis, cycling, exercise or other. exercise is a workout such as squats, arm raises, leg lifts, stretching, push-ups or skipping, or when they only say exercise. Farm work and house work are other.
- minutes: a number only if a time was spoken, else null. An hour is 60, half an hour 30, one and a half hours 90. Steps and kilometres are not minutes.
- day: yesterday only if they say so, else today.
- note: for other, two or three words for the activity in their own language, else "".
activity: for time and suggest, the activity only if this sentence names it, else null.
period: for time, steps and progress, today, yesterday, week or all. Use today if they don't say.
guide: the id of the one guided video below that this sentence names or describes, in any language or by its Sanskrit name, else null. "Let us do Surya Namaskar now" is start with guide sun-salutation. "Show me", "open" or "how to do" a video below, or only its name, is videos with its guide. Marching on the spot in any words is marching-in-place, and lifting the arms or dumbbells is arm-raises. Never guess: null for only yoga, exercise or walking, for a pose or exercise not below, and for "yes". Also null when they only name a part of the body.
part: what they want a yoga pose or exercise for, else null. One of knees (घुटने, ಮಂಡಿ, ಮೊಣಕಾಲು), legs (पैर, टाँग, ಕಾಲು), hips (कूल्हे, ಸೊಂಟ), back (पीठ, कमर, ಬೆನ್ನು), shoulders (कंधे, ಭುಜ, ಹೆಗಲು), arms (हाथ, बाँह, ಕೈ, ತೋಳು), stomach (पेट, ಹೊಟ್ಟೆ), balance (संतुलन, ಸಮತೋಲನ), relaxing (आराम, नींद, ನಿದ್ದೆ, ನೆಮ್ಮದಿ). "Tell me an exercise for my knees" is suggest with part knees, and unwell is false because they mention no pain. relaxing is also for sleep, stress or a calm mind. stomach is also for gas or digestion. null for any other part of the body.
Guided videos:
${GUIDES.map((g) => `- ${g.id}: ${Object.values(g.name).join(", ")}`).join("\n")}`;

/** What the model returns. `unwell` is asked separately, because "I walked, and now my chest hurts" is also a log. */
type Raw = Omit<Heard, "text"> & { unwell: boolean };

const EXAMPLES: [string, Raw, Turn?][] = [
  ["कल एक घंटा साइकिल चलाई", { unwell: false, intent: "log", entries: [{ activity: "cycling", minutes: 60, day: "yesterday", note: "" }], activity: null, period: "today" }],
  ["ನನ್ನ ಬೆನ್ನು ನೋಯುತ್ತಿದೆ", { unwell: true, intent: "health", entries: [], activity: null, period: "today" }],
  ["सुबह योग किया, अब चक्कर आ रहा है", { unwell: true, intent: "health", entries: [], activity: null, period: "today" }],
  ["I am going to play badminton now", { unwell: false, intent: "start", entries: [{ activity: "badminton", minutes: null, day: "today", note: "" }], activity: null, period: "today" }],
  [
    "Yes please",
    { unwell: false, intent: "start", entries: [{ activity: "cycling", minutes: null, day: "today", note: "" }], activity: null, period: "today" },
    { you: "Which exercise is good for me today?", kadam: "How about some cycling today? Shall I start the timer?" },
  ],
  ["I am cycling for 20 minutes", { unwell: false, intent: "start", entries: [{ activity: "cycling", minutes: 20, day: "today", note: "" }], activity: null, period: "today" }],
  ["मैं 15 मिनट टहलने जा रही हूँ", { unwell: false, intent: "start", entries: [{ activity: "walk", minutes: 15, day: "today", note: "" }], activity: null, period: "today" }],
  ["ಈ ವಾರ ಎಷ್ಟು ಹೊತ್ತು ಯೋಗ ಮಾಡಿದ್ದೀನಿ?", { unwell: false, intent: "time", entries: [], activity: "yoga", period: "week" }],
  ["ಈಗ ತ್ರಿಕೋಣಾಸನ ಮಾಡೋಣ", { unwell: false, intent: "start", entries: [{ activity: "yoga", minutes: null, day: "today", note: "" }], activity: null, period: "today", guide: "triangle-pose" }],
  ["कमर के लिए कोई योग बताइए", { unwell: false, intent: "suggest", entries: [], activity: "yoga", period: "today", part: "back" }],
  ["आज कितने मिनट हुए?", { unwell: false, intent: "time", entries: [], activity: null, period: "today" }],
];

const object = (properties: Record<string, unknown>) => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});
const SCHEMA = object({
  unwell: { type: "boolean" },
  intent: { type: "string", enum: INTENTS },
  entries: {
    type: "array",
    items: object({
      activity: { type: "string", enum: ACTIVITIES },
      minutes: { type: ["integer", "null"] },
      day: { type: "string", enum: ["today", "yesterday"] },
      note: { type: "string" },
    }),
  },
  activity: { type: ["string", "null"], enum: [...ACTIVITIES, null] },
  period: { type: "string", enum: PERIODS },
  guide: { type: ["string", "null"], enum: [...GUIDES.map((g) => g.id), null] },
  part: { type: ["string", "null"], enum: [...Object.keys(PARTS), null] },
});

function ask(text: string, history: Turn[]): string {
  const before = history.map((t) => `They said: ${t.you}\nKadam said: ${t.kadam}\n`).join("");
  return `${before && `Earlier:\n${before}\n`}Sort this sentence: ${text}`;
}

/** Sarvam-105B misses some Hindi and Kannada video names, but knows the English ones. "10 mins" often breaks its reply, and "10 minutes" doesn't. */
const clearer = (text: string) =>
  GUIDES.reduce((said, { name }) => said.replaceAll(name.hi, name.en).replaceAll(name.kn, name.en), text.replace(/\bmins?\b/gi, "minutes"));

/** Sarvam-105B: works out what the person meant. `history` lets "no, 20 minutes" make sense. */
export async function understand(text: string, history: Turn[]): Promise<Heard> {
  const send = () => sarvam().chat.completionsV2(
    {
      model: "sarvam-105b",
      temperature: 0,
      max_tokens: 600,
      stop: ["\n\n"],
      messages: [
        { role: "system", content: SYSTEM },
        ...EXAMPLES.flatMap(([said, meant, after]) => [
          { role: "user" as const, content: ask(said, after ? [after] : []) },
          { role: "assistant" as const, content: JSON.stringify({ ...meant, guide: meant.guide ?? null, part: meant.part ?? null }) },
        ]),
        { role: "user", content: ask(clearer(text), history) },
      ],
      response_format: { type: "json_schema", json_schema: { name: "kadam", strict: true, schema: SCHEMA } },
    },
    LIMITS,
  );
  // A reply can be one line or many. Some are "{" and then only blank lines. `stop` ends those, and asking again works.
  let reply = "";
  for (let i = 0; i < 5 && !reply.endsWith("}"); i++) reply = (await send()).choices[0].message.content ?? "";
  return check(text, JSON.parse(reply));
}

/** The schema guarantees the shape. This guarantees sensible values. */
function check(text: string, raw: Raw): Heard {
  if (!INTENTS.includes(raw.intent as (typeof INTENTS)[number])) throw new Error("Unknown intent");
  const known = (a: Activity | null) => ACTIVITIES.includes(a as Activity);
  const entries = raw.entries
    .filter((e) => known(e.activity))
    .slice(0, 5)
    .map((e): Entry => ({
      activity: e.activity,
      minutes: Number.isInteger(e.minutes) && e.minutes! >= 1 && e.minutes! <= 720 ? e.minutes : null,
      day: e.day === "yesterday" ? "yesterday" : "today",
      note: e.activity === "other" ? String(e.note).trim().slice(0, 40) : "",
    }));
  return {
    text,
    // Health comes before everything else.
    // "I walked 3000 steps" tells us about a walk. "How many steps did I walk?" has no number, and must add nothing.
    intent: raw.unwell ? "health" : !entries.length && asksForLeaderboard(text) ? "leaderboard" : raw.intent === "steps" && entries.length && /\p{Nd}/u.test(text) ? "log" : raw.intent === "log" && entries.length === 1 && isDoingNow(text) ? "start" : raw.intent,
    entries,
    // "How much did I do?" sometimes comes back as something else, which would hide everything they did.
    activity: known(raw.activity) && raw.activity !== "other" ? raw.activity : null,
    period: PERIODS.includes(raw.period) ? raw.period : "today",
    guide: GUIDES.find((g) => g.id === raw.guide)?.id ?? null,
    part: raw.part && Object.hasOwn(PARTS, raw.part) ? (raw.part as Part) : null,
  };
}

/** An error's kind for the server log, without anything the person said. */
export function reason(error: unknown): string {
  return error instanceof SarvamAIError ? `Sarvam ${error.statusCode ?? "timed out"}` : error instanceof Error ? error.name : "unknown";
}
