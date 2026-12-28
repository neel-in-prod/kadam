import type { Entry, Part, Say } from "@/lib/conversation";
import { GUIDES, type Guide } from "@/lib/guides";
import type { Activity, Lang } from "@/lib/types";
import { community } from "./community";
import { estimated } from "./progress";

// What Kadam says aloud. Everyday speech, so it differs from the labels in index.ts.
// Drafts. A native speaker of Hindi and of Kannada must review these before launch.

type Sayer = { [K in Say["key"]]: (s: Extract<Say, { key: K }>) => string };
type Done = Omit<Entry, "note">;

/** The first activity today whose minutes are missing. */
const unknown = (done: Done[]) => done.find((d) => d.day === "today" && d.minutes === null)?.activity;

const PART: Record<Lang, Record<Part, string>> = {
  en: {
    knees: "your knees", legs: "your legs", hips: "your hips", back: "your back", shoulders: "your shoulders",
    arms: "your arms", stomach: "your stomach", balance: "balance", relaxing: "relaxing",
  },
  hi: {
    knees: "घुटनों", legs: "पैरों", hips: "कूल्हों", back: "कमर", shoulders: "कंधों",
    arms: "बाँहों", stomach: "पेट", balance: "संतुलन", relaxing: "आराम",
  },
  kn: {
    knees: "ಮಂಡಿಗೆ", legs: "ಕಾಲಿಗೆ", hips: "ಸೊಂಟಕ್ಕೆ", back: "ಬೆನ್ನಿಗೆ", shoulders: "ಭುಜಕ್ಕೆ",
    arms: "ತೋಳಿಗೆ", stomach: "ಹೊಟ್ಟೆಗೆ", balance: "ಬ್ಯಾಲೆನ್ಸ್‌ಗೆ", relaxing: "ರಿಲ್ಯಾಕ್ಸ್ ಆಗೋಕೆ",
  },
};

const guideName = (id: Guide["id"], lang: Lang) => GUIDES.find((g) => g.id === id)!.name[lang];

const EN: Record<Activity, string> = {
  walk: "walking", yoga: "yoga", badminton: "badminton", table_tennis: "table tennis", cycling: "cycling", exercise: "exercise", other: "that activity",
};
const enMinutes = (n: number) => `${n} ${n === 1 ? "minute" : "minutes"}`;
const enDays = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const enList = (items: string[]) => items.join(", ").replace(/, ([^,]*)$/, " and $1");

const en: Sayer = {
  progress: ({ period, minutes, days, steps, complete }) => {
    const when = { today: "Today", yesterday: "Yesterday", week: "This week", all: "In total" }[period];
    if (!days) return `${when}, no activity recorded.`;
    const walk = complete ? `${estimated("en", steps)} walked.` : "I can't estimate walking distance without complete step counts.";
    return `${when}, ${enMinutes(minutes)} recorded across ${enDays(days)}. I counted ${steps} steps. ${walk}`;
  },
  welcome: () => "Hello! Tap the yellow microphone and tell me what you did today.",
  hello: () => "Hello! What did you do today?",
  added: ({ done, left }) => {
    const items = done.map((d) => (d.minutes === null ? "" : `${enMinutes(d.minutes)} of `) + EN[d.activity] + (d.day === "yesterday" ? " for yesterday" : ""));
    const ask = unknown(done);
    const next = ask
      ? ` How many minutes of ${ask === "other" ? "it" : EN[ask]} did you do?`
      : left === null
        ? ""
        : left
          ? ` ${enMinutes(left)} more will complete today's ring.`
          : " Today's ring is complete, very good! Tell me again after your next one.";
    return `I've added ${enList(items)}.${next}`;
  },
  started: ({ activity, minutes }) =>
    minutes
      ? `Okay, ${enMinutes(minutes)} of ${EN[activity]}. Your time starts now. I will tell you when it is over.`
      : `Okay, I've started the timer${activity === "other" ? "" : ` for ${EN[activity]}`}. Tap Finish when you are done.`,
  timeUp: ({ activity, minutes, left }) => `Your time is over. ${en.added({ key: "added", done: [{ activity, minutes, day: "today" }], left })}`,
  time: ({ activity, period, minutes, active }) => {
    const when = { today: "today", yesterday: "yesterday", week: "this week", all: "in total" }[period];
    const what = activity && activity !== "other" ? ` of ${EN[activity]}` : "";
    if (minutes) return `You did ${enMinutes(minutes)}${what} ${when}.`;
    if (active) return `You were active ${when}, but the minutes were not noted.`;
    return period === "today" ? "Nothing yet today. Even ten minutes is good." : `Nothing is noted ${when}.`;
  },
  days: ({ week, streak }) => `You were active on ${enDays(week)} this week.${streak ? ` Your streak is ${enDays(streak)}.` : ""}`,
  steps: ({ minutes, steps }) =>
    steps
      ? `I counted ${steps} steps today.`
      : `I count steps when you start a walk here. I haven't counted any today. You have done ${enMinutes(minutes)}.`,
  suggest: ({ activity, left }) =>
    left
      ? `How about some ${EN[activity]} today? ${enMinutes(left)} will complete your ring. Shall I start the timer?`
      : `Today's ring is already complete. If you want to do more, ${EN[activity]} is good. Shall I start the timer?`,
  undone: () => "Okay, I've removed it.",
  nothingToUndo: () => "I haven't added anything just now. You can tap Undo under a picture.",
  yesterdayScreen: () => "Tap what you did yesterday.",
  leaderboard: ({ place, count }) =>
    count === null || (place && count === 1)
      ? "Here is the leaderboard."
      : !count
        ? "The leaderboard shows the people in your groups. First join a group, or create your own."
        : place
          ? `${community.en.place(place, count)} on the leaderboard.`
          : "Here is the leaderboard. Do an activity today, and you will get a place.",
  settingsScreen: () => "Here you can change your name, activities and daily goal.",
  guide: ({ guide }) => `Here is ${guideName(guide, "en")}. Tap Start when you are ready.`,
  try: ({ part }) => `For ${PART.en[part]}, try this. Tap Start when you are ready.`,
  videos: () => "Here are the videos. Tap one and do it along.",
  groups: () => "Here are the groups. You can join one, or create your own.",
  rest: () => "No problem. Rest is good too. See you tomorrow.",
  health: () => "Please stop and rest, and talk to a doctor or health worker. If you have chest pain or trouble breathing, get medical help at once.",
  no: () => "Okay. Tap the microphone whenever you need me.",
  help: () => "I didn't understand that. You can say, I walked for 30 minutes, or ask, how much did I do today?",
  silence: () => "I couldn't hear you. Please tap the microphone and speak again.",
};

const HI: Record<Activity, string> = {
  walk: "टहलना", yoga: "योग", badminton: "बैडमिंटन", table_tennis: "टेबल टेनिस", cycling: "साइकिल चलाना", exercise: "व्यायाम", other: "आपका काम",
};

const hi: Sayer = {
  progress: ({ period, minutes, days, steps, complete }) => {
    const when = { today: "आज", yesterday: "कल", week: "इस हफ़्ते", all: "कुल मिलाकर" }[period];
    if (!days) return `${when} कोई गतिविधि दर्ज नहीं है।`;
    const walk = complete ? `${estimated("hi", steps)} पैदल।` : "कदमों की पूरी गिनती के बिना दूरी का अनुमान नहीं लगा सकती।";
    return `${when} ${days} दिन में ${minutes} मिनट दर्ज हुए। ${steps} कदम गिने। ${walk}`;
  },
  welcome: () => "नमस्ते! पीले माइक को दबाइए, और बताइए आज आपने क्या किया।",
  hello: () => "नमस्ते! बताइए, आज आपने क्या किया?",
  added: ({ done, left }) => {
    const items = done.map((d) => (d.day === "yesterday" ? "कल का " : "") + (d.minutes === null ? "" : `${d.minutes} मिनट `) + HI[d.activity]);
    const ask = unknown(done);
    const next = ask
      ? ` ${HI[ask]} कितने मिनट हुआ?`
      : left === null
        ? ""
        : left
          ? ` ${left} मिनट और करेंगे तो आज का घेरा पूरा हो जाएगा।`
          : " आज का घेरा पूरा हो गया, बहुत बढ़िया! अगली बार कुछ करें तो फिर बताइए।";
    return `${items.join(", ").replace(/, ([^,]*)$/, " और $1")} जोड़ दिया है।${next}`;
  },
  started: ({ activity, minutes }) =>
    minutes
      ? `ठीक है, ${minutes} मिनट ${HI[activity]}। समय शुरू हो गया है। पूरा होने पर मैं बता दूँगी।`
      : `ठीक है, ${activity === "other" ? "" : `${HI[activity]} का `}टाइमर शुरू कर दिया है। हो जाए तो पूरा हुआ दबाइए।`,
  timeUp: ({ activity, minutes, left }) => `समय पूरा हो गया। ${hi.added({ key: "added", done: [{ activity, minutes, day: "today" }], left })}`,
  time: ({ activity, period, minutes, active }) => {
    const when = { today: "आज", yesterday: "कल", week: "इस हफ़्ते", all: "अब तक कुल" }[period];
    const what = activity && activity !== "other" ? ` ${HI[activity]}` : "";
    if (minutes) return `${when} आपने ${minutes} मिनट${what} किया है।`;
    if (active) return `${when} आपने किया था, पर मिनट नहीं लिखे हैं।`;
    return period === "today" ? "आज अभी कुछ नहीं लिखा है। दस मिनट भी काफ़ी हैं।" : `${when} कुछ नहीं लिखा है।`;
  },
  days: ({ week, streak }) => `इस हफ़्ते आपने ${week} दिन किया है।${streak ? ` आपका सिलसिला ${streak} दिन का है।` : ""}`,
  steps: ({ minutes, steps }) =>
    steps
      ? `आज मैंने आपके ${steps} कदम गिने।`
      : `यहाँ से टहलना शुरू करने पर मैं कदम गिनती हूँ। आज अभी कोई कदम नहीं गिना। आज ${minutes} मिनट हुए हैं।`,
  suggest: ({ activity, left }) =>
    left
      ? `आज ${HI[activity]} कैसा रहेगा? ${left} मिनट में घेरा पूरा हो जाएगा। टाइमर शुरू करूँ?`
      : `आज का घेरा पूरा हो चुका है। और मन हो तो ${HI[activity]} अच्छा रहेगा। टाइमर शुरू करूँ?`,
  undone: () => "ठीक है, हटा दिया है।",
  nothingToUndo: () => "अभी मैंने कुछ नहीं जोड़ा है। तस्वीर के नीचे वापस लें दबा सकते हैं।",
  yesterdayScreen: () => "कल जो किया था, उस तस्वीर को दबाइए।",
  leaderboard: ({ place, count }) =>
    count === null || (place && count === 1)
      ? "लीडरबोर्ड यहाँ है।"
      : !count
        ? "लीडरबोर्ड में आपके ग्रुप के लोग दिखते हैं। पहले किसी ग्रुप में जुड़िए या अपना बनाइए।"
        : place
          ? `लीडरबोर्ड में ${count} लोगों में आप ${place} नंबर पर हैं।`
          : "लीडरबोर्ड यहाँ है। आज कुछ कीजिए, तो आपका भी नंबर आएगा।",
  settingsScreen: () => "यहाँ आप अपना नाम, काम और रोज़ का लक्ष्य बदल सकते हैं।",
  guide: ({ guide }) => `${guideName(guide, "hi")} खुल गया है। तैयार हों, तो शुरू करें दबाइए।`,
  try: ({ part }) => `${PART.hi[part]} के लिए यह कीजिए। तैयार हों, तो शुरू करें दबाइए।`,
  videos: () => "वीडियो यहाँ हैं। एक दबाइए और साथ-साथ कीजिए।",
  groups: () => "ग्रुप यहाँ हैं। किसी में जुड़िए या अपना बनाइए।",
  rest: () => "कोई बात नहीं, आराम भी ज़रूरी है। कल मिलेंगे।",
  health: () => "अभी रुक जाइए और आराम कीजिए। डॉक्टर या स्वास्थ्य कार्यकर्ता से बात कीजिए। सीने में दर्द या साँस की तकलीफ़ हो तो तुरंत डॉक्टर की मदद लीजिए।",
  no: () => "ठीक है। ज़रूरत हो तो माइक दबाइए।",
  help: () => "मैं समझ नहीं पाई। आप कह सकते हैं, मैंने 30 मिनट वॉक की। या पूछिए, आज कितना हुआ?",
  silence: () => "आवाज़ नहीं आई। माइक दबाकर फिर से बोलिए।",
};

const KN: Record<Activity, string> = {
  walk: "ವಾಕಿಂಗ್", yoga: "ಯೋಗ", badminton: "ಬ್ಯಾಡ್ಮಿಂಟನ್", table_tennis: "ಟೇಬಲ್ ಟೆನಿಸ್", cycling: "ಸೈಕ್ಲಿಂಗ್", exercise: "ವ್ಯಾಯಾಮ", other: "ನಿಮ್ಮ ಕೆಲಸ",
};

const kn: Sayer = {
  progress: ({ period, minutes, days, steps, complete }) => {
    const when = { today: "ಇಂದು", yesterday: "ನಿನ್ನೆ", week: "ಈ ವಾರ", all: "ಒಟ್ಟಾಗಿ" }[period];
    if (!days) return `${when} ಯಾವುದೇ ಚಟುವಟಿಕೆ ದಾಖಲಾಗಿಲ್ಲ.`;
    const walk = complete ? `${estimated("kn", steps)} ನಡೆದಿದ್ದೀರಿ.` : "ಎಲ್ಲಾ ಹೆಜ್ಜೆಗಳ ಎಣಿಕೆ ಇಲ್ಲದೆ ದೂರ ಅಂದಾಜಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ.";
    return `${when} ${days} ದಿನಗಳಲ್ಲಿ ${minutes} ನಿಮಿಷ ದಾಖಲಾಗಿದೆ. ${steps} ಹೆಜ್ಜೆ ಎಣಿಸಲಾಗಿದೆ. ${walk}`;
  },
  welcome: () => "ನಮಸ್ಕಾರ! ಹಳದಿ ಮೈಕ್ ಒತ್ತಿ, ಇವತ್ತು ಏನ್ ಮಾಡಿದ್ರಿ ಅಂತ ಹೇಳಿ.",
  hello: () => "ನಮಸ್ಕಾರ! ಇವತ್ತು ಏನ್ ಮಾಡಿದ್ರಿ, ಹೇಳಿ?",
  added: ({ done, left }) => {
    const items = done.map((d) => (d.day === "yesterday" ? "ನಿನ್ನೆದು " : "") + (d.minutes === null ? "" : `${d.minutes} ನಿಮಿಷ `) + KN[d.activity]);
    const ask = unknown(done);
    const next = ask
      ? ` ${KN[ask]} ಎಷ್ಟು ನಿಮಿಷ ಆಯ್ತು?`
      : left === null
        ? ""
        : left
          ? ` ಇನ್ನೂ ${left} ನಿಮಿಷ ಮಾಡಿದ್ರೆ ಇವತ್ತಿನ ಉಂಗುರ ಪೂರ್ತಿ ಆಗುತ್ತೆ.`
          : " ಇವತ್ತಿನ ಉಂಗುರ ಪೂರ್ತಿ ಆಯ್ತು, ತುಂಬಾ ಚೆನ್ನಾಗಿ ಮಾಡಿದ್ರಿ! ಮುಂದಿನ ಸಲ ಮಾಡಿದಾಗ ಮತ್ತೆ ಹೇಳಿ.";
    return `${items.join(", ").replace(/, ([^,]*)$/, " ಮತ್ತೆ $1")} ಸೇರಿಸಿದ್ದೀನಿ.${next}`;
  },
  started: ({ activity, minutes }) =>
    minutes
      ? `ಸರಿ, ${minutes} ನಿಮಿಷ ${KN[activity]}. ಟೈಮ್ ಶುರು ಆಯ್ತು. ಮುಗಿದ್ಮೇಲೆ ನಾನೇ ಹೇಳ್ತೀನಿ.`
      : `ಸರಿ, ${activity === "other" ? "" : `${KN[activity]} `}ಟೈಮರ್ ಶುರು ಮಾಡಿದ್ದೀನಿ. ಆದ್ಮೇಲೆ ಮುಗಿಯಿತು ಒತ್ತಿ.`,
  timeUp: ({ activity, minutes, left }) => `ಟೈಮ್ ಮುಗಿಯಿತು. ${kn.added({ key: "added", done: [{ activity, minutes, day: "today" }], left })}`,
  time: ({ activity, period, minutes, active }) => {
    const when = { today: "ಇವತ್ತು", yesterday: "ನಿನ್ನೆ", week: "ಈ ವಾರ", all: "ಇಲ್ಲಿವರೆಗೂ ಒಟ್ಟು" }[period];
    const what = activity && activity !== "other" ? ` ${KN[activity]}` : "";
    if (minutes) return `${when} ನೀವು ${minutes} ನಿಮಿಷ${what} ಮಾಡಿದ್ದೀರ.`;
    if (active) return `${when} ನೀವು ಮಾಡಿದ್ದೀರ, ಆದ್ರೆ ಎಷ್ಟು ನಿಮಿಷ ಅಂತ ಬರೆದಿಲ್ಲ.`;
    return period === "today" ? "ಇವತ್ತು ಇನ್ನೂ ಏನೂ ಬರೆದಿಲ್ಲ. ಹತ್ತು ನಿಮಿಷ ಮಾಡಿದ್ರೂ ಸಾಕು." : `${when} ಏನೂ ಬರೆದಿಲ್ಲ.`;
  },
  days: ({ week, streak }) => `ಈ ವಾರ ನೀವು ${week} ದಿನ ಮಾಡಿದ್ದೀರ.${streak ? ` ನಿಮ್ಮ ಸರಣಿ ${streak} ದಿನ ಆಗಿದೆ.` : ""}`,
  steps: ({ minutes, steps }) =>
    steps
      ? `ಇವತ್ತು ನಿಮ್ಮ ${steps} ಹೆಜ್ಜೆ ಎಣಿಸಿದ್ದೀನಿ.`
      : `ಇಲ್ಲಿಂದ ನಡಿಗೆ ಶುರು ಮಾಡಿದ್ರೆ ನಾನು ಹೆಜ್ಜೆ ಎಣಿಸ್ತೀನಿ. ಇವತ್ತು ಇನ್ನೂ ಎಣಿಸಿಲ್ಲ. ಇವತ್ತು ${minutes} ನಿಮಿಷ ಆಗಿದೆ.`,
  suggest: ({ activity, left }) =>
    left
      ? `ಇವತ್ತು ${KN[activity]} ಮಾಡಬಹುದಾ? ${left} ನಿಮಿಷ ಮಾಡಿದ್ರೆ ಉಂಗುರ ಪೂರ್ತಿ ಆಗುತ್ತೆ. ಟೈಮರ್ ಶುರು ಮಾಡ್ಲಾ?`
      : `ಇವತ್ತಿನ ಉಂಗುರ ಆಗ್ಲೇ ಪೂರ್ತಿ ಆಗಿದೆ. ಇನ್ನೂ ಮಾಡ್ಬೇಕು ಅನ್ಸಿದ್ರೆ ${KN[activity]} ಮಾಡಿ. ಟೈಮರ್ ಶುರು ಮಾಡ್ಲಾ?`,
  undone: () => "ಸರಿ, ತೆಗೆದು ಹಾಕಿದ್ದೀನಿ.",
  nothingToUndo: () => "ಈಗ ನಾನು ಏನೂ ಸೇರಿಸಿಲ್ಲ. ಚಿತ್ರದ ಕೆಳಗೆ ರದ್ದು ಮಾಡಿ ಒತ್ತಬಹುದು.",
  yesterdayScreen: () => "ನಿನ್ನೆ ಏನ್ ಮಾಡಿದ್ರೋ, ಆ ಚಿತ್ರ ಒತ್ತಿ.",
  leaderboard: ({ place, count }) =>
    count === null || (place && count === 1)
      ? "ಲೀಡರ್‌ಬೋರ್ಡ್ ಇಲ್ಲಿದೆ."
      : !count
        ? "ಲೀಡರ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಗ್ರೂಪ್‌ನವರು ಕಾಣ್ತಾರೆ. ಮೊದಲು ಒಂದು ಗ್ರೂಪ್‌ಗೆ ಸೇರಿ, ಅಥವಾ ನೀವೇ ಮಾಡಿ."
        : place
          ? `ಲೀಡರ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ${count} ಜನರಲ್ಲಿ ನಿಮ್ಮ ಸ್ಥಾನ ${place}.`
          : "ಲೀಡರ್‌ಬೋರ್ಡ್ ಇಲ್ಲಿದೆ. ಇವತ್ತು ಏನಾದ್ರೂ ಮಾಡಿ, ನಿಮಗೂ ಒಂದು ಸ್ಥಾನ ಸಿಗುತ್ತೆ.",
  settingsScreen: () => "ಇಲ್ಲಿ ನಿಮ್ಮ ಹೆಸರು, ಚಟುವಟಿಕೆ, ದಿನದ ಗುರಿ ಬದಲಾಯಿಸಬಹುದು.",
  guide: ({ guide }) => `${guideName(guide, "kn")} ಇಲ್ಲಿದೆ. ರೆಡಿ ಆದ್ಮೇಲೆ, ಶುರು ಮಾಡಿ ಅನ್ನೋದನ್ನ ಒತ್ತಿ.`,
  try: ({ part }) => `${PART.kn[part]} ಇದನ್ನ ಮಾಡಿ ನೋಡಿ. ರೆಡಿ ಆದ್ಮೇಲೆ, ಶುರು ಮಾಡಿ ಅನ್ನೋದನ್ನ ಒತ್ತಿ.`,
  videos: () => "ವಿಡಿಯೋಗಳು ಇಲ್ಲಿವೆ. ಒಂದನ್ನ ಒತ್ತಿ, ಜೊತೆಗೇ ಮಾಡಿ.",
  groups: () => "ಗ್ರೂಪ್‌ಗಳು ಇಲ್ಲಿವೆ. ಒಂದಕ್ಕೆ ಸೇರಿ, ಅಥವಾ ನೀವೇ ಮಾಡಿ.",
  rest: () => "ಪರ್ವಾಗಿಲ್ಲ, ರೆಸ್ಟ್ ಕೂಡ ಬೇಕು. ನಾಳೆ ಸಿಗೋಣ.",
  health: () => "ಈಗ ನಿಲ್ಲಿಸಿ, ರೆಸ್ಟ್ ಮಾಡಿ. ಡಾಕ್ಟರ್ ಅಥವಾ ಆರೋಗ್ಯ ಕಾರ್ಯಕರ್ತರ ಹತ್ರ ಮಾತಾಡಿ. ಎದೆ ನೋವು ಅಥವಾ ಉಸಿರಾಡೋಕೆ ಕಷ್ಟ ಆದ್ರೆ, ತಕ್ಷಣ ಡಾಕ್ಟರ್ ಸಹಾಯ ತಗೊಳ್ಳಿ.",
  no: () => "ಸರಿ. ಬೇಕಾದಾಗ ಮೈಕ್ ಒತ್ತಿ.",
  help: () => "ನನಗೆ ಅರ್ಥ ಆಗ್ಲಿಲ್ಲ. ನೀವು, 30 ನಿಮಿಷ ವಾಕಿಂಗ್ ಮಾಡಿದೆ ಅಂತ ಹೇಳಬಹುದು. ಇಲ್ಲಾ, ಇವತ್ತು ಎಷ್ಟು ಆಯ್ತು ಅಂತ ಕೇಳಿ.",
  silence: () => "ಕೇಳಿಸ್ಲಿಲ್ಲ. ಮೈಕ್ ಒತ್ತಿ ಮತ್ತೆ ಹೇಳಿ.",
};

const sayers: Record<Lang, Sayer> = { en, hi, kn };

export function replyText(lang: Lang, say: Say): string {
  return (sayers[lang][say.key] as (s: Say) => string)(say);
}
