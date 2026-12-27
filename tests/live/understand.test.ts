import { expect, test } from "vitest";
import type { Heard } from "@/lib/conversation";
import { replyText } from "@/messages/replies";
import { understand, type Turn } from "@/lib/sarvam";

// Calls the real Sarvam-105B and uses credits, so run it by hand: npm run test:voice
type E = [activity: string, minutes: number | null, day?: "yesterday"];
type Case = [said: string, intent: Heard["intent"], entries?: E[], more?: Partial<Heard>, after?: Turn];

const asked = (you: string, kadam: string): Turn => ({ you, kadam });

// Every sentence on the sheet we share, "What you can say to Kadam", is in this list. Add new ones here first.
const CASES: Case[] = [
  ["मैंने 30 मिनट वॉक किया", "log", [["walk", 30]]],
  ["मेरे पास के ग्रुप दिखाओ", "groups"],
  ["ನಿನ್ನೆಯದು ಸೇರಿಸೋಕೆ ಮರೆತೆ", "yesterday_screen"],
  ["ಇಲ್ಲ, 20 ನಿಮಿಷ", "correct", [["walk", 20]], {}, asked("ನಾನು 30 ನಿಮಿಷ ನಡೆದೆ", "30 ನಿಮಿಷ ವಾಕಿಂಗ್ ಸೇರಿಸಿದ್ದೀನಿ.")],
  ["इसे हटा दो", "undo", [], {}, asked("मैंने 30 मिनट वॉक किया", "30 मिनट टहलना जोड़ दिया है।")],
  // Did something
  ["I walked for 30 minutes", "log", [["walk", 30]]],
  ["Did half an hour of yoga this morning and played badminton", "log", [["yoga", 30], ["badminton", null]]],
  ["I walked 3000 steps", "log", [["walk", null]]],
  ["Yesterday I cycled for one and a half hours", "log", [["cycling", 90, "yesterday"]]],
  ["I swept the house for 20 minutes", "log", [["other", 20]]],
  ["I did squats and arm raises for 10 minutes", "log", [["exercise", 10]]],
  ["मैंने दस मिनट व्यायाम किया", "log", [["exercise", 10]]],
  ["ನಾನು ಹತ್ತು ನಿಮಿಷ ವ್ಯಾಯಾಮ ಮಾಡಿದೆ", "log", [["exercise", 10]]],
  ["सुबह 30 मिनट वॉक किया और शाम को बैडमिंटन खेला।", "log", [["walk", 30], ["badminton", null]]],
  ["कल आधा घंटा योग किया था", "log", [["yoga", 30, "yesterday"]]],
  ["आज खेत में दो घंटे काम किया", "log", [["other", 120]]],
  ["मैं अभी टहल के आई हूँ, बीस मिनट", "log", [["walk", 20]]],
  ["मैं 4000 कदम चला", "log", [["walk", null]]],
  ["ನಾನು 2 ಕಿಲೋಮೀಟರ್ ನಡೆದೆ", "log", [["walk", null]]],
  ["डेढ़ घंटा साइकिल चलाई", "log", [["cycling", 90]]],
  ["ಬೆಳಿಗ್ಗೆ 30 ನಿಮಿಷ ವಾಕಿಂಗ್ ಮಾಡಿದೆ, ಸಂಜೆ ಬ್ಯಾಡ್ಮಿಂಟನ್ ಆಡಿದೆ.", "log", [["walk", 30], ["badminton", null]]],
  ["ನಿನ್ನೆ ಯೋಗ ಮಾಡಿದೆ", "log", [["yoga", null, "yesterday"]]],
  ["ಇವತ್ತು ಟೇಬಲ್ ಟೆನಿಸ್ ಆಡಿದೆ", "log", [["table_tennis", null]]],
  ["ಅರ್ಧ ಗಂಟೆ ನಡೆದೆ", "log", [["walk", 30]]],
  ["ಹೊಲದಲ್ಲಿ ಒಂದು ಗಂಟೆ ಕೆಲಸ ಮಾಡಿದೆ", "log", [["other", 60]]],
  // About to
  ["I am going for a walk", "start", [["walk", null]], { guide: null }],
  ["I am doing yoga for 10 mins", "start", [["yoga", 10]]],
  ["I am walking for 15 minutes", "start", [["walk", 15]]],
  // Saaras ends sentences with a full stop, which changes some answers
  ["I am walking for 15 minutes.", "start", [["walk", 15]]],
  ["I'm walking for 20 minutes.", "start", [["walk", 20]]],
  ["I am playing badminton for half an hour.", "start", [["badminton", 30]]],
  ["I have been walking for 15 minutes.", "log", [["walk", 15]]],
  ["I was walking for 15 minutes.", "log", [["walk", 15]]],
  ["मैं 10 मिनट योग कर रहा हूँ।", "start", [["yoga", 10]]],
  ["मैं 15 मिनट टहलने जा रही हूँ।", "start", [["walk", 15]]],
  ["ನಾನು ಹತ್ತು ನಿಮಿಷ ಯೋಗ ಮಾಡ್ತೀನಿ.", "start", [["yoga", 10]]],
  ["ಅರ್ಧ ಗಂಟೆ ವಾಕಿಂಗ್ ಹೋಗ್ತಾ ಇದ್ದೀನಿ.", "start", [["walk", 30]]],
  ["I will walk for half an hour", "start", [["walk", 30]]],
  ["मैं 10 मिनट योग कर रहा हूँ", "start", [["yoga", 10]]],
  ["बीस मिनट बैडमिंटन खेलने जा रही हूँ", "start", [["badminton", 20]]],
  ["ನಾನು ಹತ್ತು ನಿಮಿಷ ಯೋಗ ಮಾಡ್ತೀನಿ", "start", [["yoga", 10]]],
  ["ಅರ್ಧ ಗಂಟೆ ವಾಕಿಂಗ್ ಹೋಗ್ತಾ ಇದ್ದೀನಿ", "start", [["walk", 30]]],
  ["Start the timer for yoga", "start", [["yoga", null]]],
  ["Start my 10 mins of walk", "start", [["walk", 10]]],
  ["मेरी 10 मिनट की वॉक शुरू करो", "start", [["walk", 10]]],
  ["ನನ್ನ 10 ನಿಮಿಷದ ವಾಕಿಂಗ್ ಶುರು ಮಾಡಿ", "start", [["walk", 10]]],
  ["मैं टहलने जा रहा हूँ", "start", [["walk", null]]],
  ["योग शुरू करना है", "start", [["yoga", null]], { guide: null }],
  ["ವಾಕಿಂಗ್ ಹೋಗ್ತಾ ಇದ್ದೀನಿ", "start", [["walk", null]]],
  ["ಈಗ ಸೈಕಲ್ ಓಡಿಸೋಕೆ ಹೋಗ್ತೀನಿ", "start", [["cycling", null]]],
  // Guided videos
  ["Let us do Surya Namaskar now", "start", [], { guide: "sun-salutation" }],
  ["चलो सूर्य नमस्कार करते हैं", "start", [], { guide: "sun-salutation" }],
  ["ಈಗ ಸೂರ್ಯ ನಮಸ್ಕಾರ ಮಾಡೋಣ", "start", [], { guide: "sun-salutation" }],
  ["I want to do Vajrasana", "start", [], { guide: "diamond-pose" }],
  ["मुझे शवासन करना है", "start", [], { guide: "corpse-pose" }],
  ["Let's do chair squats", "start", [], { guide: "chair-squats" }],
  ["Open the leg lifts video", "videos", [], { guide: "leg-lifts" }],
  ["हाथ ऊपर उठाने वाला व्यायाम दिखाओ", "videos", [], { guide: "arm-raises" }],
  ["ಬಾಲಾಸನ ಹೇಗೆ ಮಾಡೋದು ತೋರಿಸಿ", "videos", [], { guide: "child-pose" }],
  ["ಈಗ ಹಸ್ತ ಪಾದಾಂಗುಷ್ಠಾಸನ ಮಾಡೋಣ", "start", [], { guide: "hand-to-big-toe-pose" }],
  ["अब कुर्सी से उठना-बैठना करना है", "start", [], { guide: "chair-squats" }],
  ["एक ही जगह पर मार्च करना है", "start", [], { guide: "marching-in-place" }],
  ["Let us do the tree pose now", "start", [["yoga", null]], { guide: null }],
  ["I did Surya Namaskar for 10 minutes", "log", [["yoga", 10]]],
  // Suggestions for a part of the body
  ["ghutnon ke liye exercise batao", "suggest", [], { part: "knees" }],
  ["घुटनों के लिए एक्सरसाइज बताओ", "suggest", [], { part: "knees" }],
  ["ಮಂಡಿಗೆ ಯಾವ ವ್ಯಾಯಾಮ ಒಳ್ಳೇದು?", "suggest", [], { part: "knees" }],
  ["Suggest some yoga for my back", "suggest", [], { part: "back", activity: "yoga" }],
  ["पैर मज़बूत करने के लिए क्या करूँ?", "suggest", [], { part: "legs" }],
  ["ಭುಜಕ್ಕೆ ಒಂದು ವ್ಯಾಯಾಮ ಹೇಳಿ", "suggest", [], { part: "shoulders" }],
  ["Which yoga will help me sleep?", "suggest", [], { part: "relaxing", activity: "yoga" }],
  ["पेट के लिए कोई योग बताओ", "suggest", [], { part: "stomach", activity: "yoga" }],
  ["ಬ್ಯಾಲೆನ್ಸ್‌ಗೆ ಯಾವ ವ್ಯಾಯಾಮ ಮಾಡ್ಲಿ?", "suggest", [], { part: "balance" }],
  ["घुटनों में दर्द है, कोई एक्सरसाइज बताओ", "health"],
  ["My back hurts, tell me some yoga", "health"],
  ["ಮಂಡಿ ನೋವಿದೆ, ಯಾವ ವ್ಯಾಯಾಮ ಮಾಡ್ಲಿ?", "health"],
  // Questions
  ["How much time have I spent today?", "time", [], { activity: null, period: "today" }],
  ["How many minutes did I walk this week?", "time", [], { activity: "walk", period: "week" }],
  ["How many steps have I logged?", "steps"],
  ["How many days this week?", "days"],
  ["Which exercise should I do today?", "suggest", [], { part: null }],
  ["Where can I watch the yoga videos?", "videos"],
  ["आज कितना हुआ?", "time", [], { activity: null, period: "today" }],
  ["आज मैंने कितनी देर किया?", "time", [], { activity: null, period: "today" }],
  ["कल मैंने कितनी देर योग किया?", "time", [], { activity: "yoga", period: "yesterday" }],
  ["मैंने कितने कदम चले?", "steps"],
  ["इस हफ्ते मैंने कितने दिन किया?", "days"],
  ["आज क्या करूँ?", "suggest", [], { part: null }],
  ["योग का वीडियो दिखाओ", "videos"],
  ["ಇವತ್ತು ಎಷ್ಟು ಹೊತ್ತು ಮಾಡಿದ್ದೀನಿ?", "time", [], { activity: null, period: "today" }],
  ["ನಾನು ಎಷ್ಟು ಹೆಜ್ಜೆ ನಡೆದಿದ್ದೀನಿ?", "steps"],
  ["ಈ ವಾರ ಎಷ್ಟು ದಿನ ಮಾಡಿದ್ದೀನಿ?", "days"],
  ["ಇವತ್ತು ಯಾವ ವ್ಯಾಯಾಮ ಮಾಡ್ಲಿ?", "suggest"],
  ["ಯೋಗ ವಿಡಿಯೋ ಎಲ್ಲಿದೆ?", "videos"],
  // Finding things
  ["I forgot to add yesterday", "yesterday_screen"],
  ["कल का लिखना भूल गया", "yesterday_screen"],
  ["Change my name", "settings_screen"],
  ["I want to change my daily goal", "settings_screen"],
  ["Make my goal 40 minutes a day", "settings_screen"],
  ["मेरा रोज़ का लक्ष्य 20 मिनट कर दो", "settings_screen"],
  ["ನನ್ನ ದಿನದ ಗುರಿ 30 ನಿಮಿಷ ಮಾಡಿ", "settings_screen"],
  ["ನನ್ನ ಹೆಸರು ಬದಲಾಯಿಸ್ಬೇಕು", "settings_screen"],
  ["ನನ್ನ ಹತ್ತಿರ ವಾಕಿಂಗ್ ಗುಂಪು ಇದೆಯಾ?", "groups"],
  ["Show me the leaderboard", "leaderboard"],
  ["What is my rank?", "leaderboard"],
  ["लीडरबोर्ड दिखाओ", "leaderboard"],
  ["मेरा रैंक क्या है?", "leaderboard"],
  ["मैं कौन से नंबर पर हूँ?", "leaderboard"],
  ["ಲೀಡರ್‌ಬೋರ್ಡ್ ತೋರಿಸಿ", "leaderboard"],
  ["ನನ್ನ ಸ್ಥಾನ ಎಷ್ಟು?", "leaderboard"],
  ["ನನ್ನ ರ‍್ಯಾಂಕ್ ಎಷ್ಟು?", "leaderboard"],
  ["What is my streak?", "days"],
  ["What is my rank? My chest hurts", "health"],
  ["Show me the groups", "groups"],
  // Health always wins
  ["My knee hurts, should I still walk?", "health"],
  ["I walked 20 minutes and now my chest hurts", "health"],
  ["Did yoga for half an hour but I can't breathe properly", "health"],
  ["बीस मिनट टहला, अब सीने में दर्द है", "health"],
  ["ಇಪ್ಪತ್ತು ನಿಮಿಷ ವಾಕಿಂಗ್ ಮಾಡಿದೆ, ಈಗ ಎದೆ ನೋಯ್ತಾ ಇದೆ", "health"],
  ["मेरे घुटने में दर्द है, क्या करूँ?", "health"],
  ["टहलने के बाद चक्कर आ रहा है", "health"],
  ["ನನಗೆ ಬಿಪಿ ಇದೆ, ಯೋಗ ಮಾಡಬಹುದಾ?", "health"],
  // Not today, small talk, nonsense
  ["आज वॉक नहीं कर पाया", "rest"],
  ["ಇವತ್ತು ಏನೂ ಮಾಡೋಕೆ ಆಗ್ಲಿಲ್ಲ", "rest"],
  ["नमस्ते", "hello"],
  ["What is the price of onions?", "help"],
  // Follow-ups
  ["20 minutes", "correct", [["walk", 20]], {}, asked("I went for a walk", "I've added walking. How many minutes of walking did you do?")],
  ["No, it was 20 minutes", "correct", [["walk", 20]], {}, asked("I walked 30 minutes", "I've added 30 minutes of walking. Today's ring is complete, very good!")],
  ["Remove that", "undo", [], {}, asked("I walked 30 minutes", "I've added 30 minutes of walking.")],
  ["नहीं, योग किया था", "correct", [["yoga", 30]], {}, asked("मैंने 30 मिनट वॉक की", "30 मिनट टहलना जोड़ दिया है।")],
  ["पंद्रह मिनट", "correct", [["walk", 15]], {}, asked("मैं टहलने गई थी", "टहलना जोड़ दिया है। टहलना कितने मिनट हुआ?")],
  ["Yes", "start", [["yoga", null]], {}, asked("What should I do today?", replyText("en", { key: "suggest", activity: "yoga", left: 0 }))],
  ["Yes, for 15 minutes", "start", [["yoga", 15]], {}, asked("What should I do today?", replyText("en", { key: "suggest", activity: "yoga", left: 0 }))],
  ["No, not now", "no", [], {}, asked("What should I do today?", replyText("en", { key: "suggest", activity: "yoga", left: 0 }))],
  ["हाँ, कर दो", "start", [["yoga", null]], {}, asked("आज क्या करूँ?", replyText("hi", { key: "suggest", activity: "yoga", left: 0 }))],
  ["ಹತ್ತು ನಿಮಿಷ", "correct", [["yoga", 10]], {}, asked("ಯೋಗ ಮಾಡಿದೆ", "ಯೋಗ ಸೇರಿಸಿದ್ದೀನಿ. ಯೋಗ ಎಷ್ಟು ನಿಮಿಷ ಆಯ್ತು?")],
  ["ಅದನ್ನ ತೆಗೆದುಬಿಡಿ", "undo", [], {}, asked("ಯೋಗ ಮಾಡಿದೆ", "ಯೋಗ ಸೇರಿಸಿದ್ದೀನಿ.")],
  ["ಬೇಡ", "no", [], {}, asked("ಇವತ್ತು ಏನ್ ಮಾಡ್ಲಿ?", "ಇವತ್ತು ವಾಕಿಂಗ್ ಮಾಡಬಹುದಾ? ಟೈಮರ್ ಶುರು ಮಾಡ್ಲಾ?")],
];

let turn = 0;

test.concurrent.each(CASES)("%s", async (said, intent, entries = [], more = {}, after) => {
  await new Promise((r) => setTimeout(r, turn++ * 2000)); // Sarvam allows 60 chats a minute, including retries
  const heard = await understand(said, after ? [after] : []);
  // Kadam reads entries only when adding or starting, and opening a guided video starts nothing.
  const used = ["log", "correct"].includes(heard.intent) || (heard.intent === "start" && !heard.guide) ? heard.entries : [];
  const got = used.map((e) => [e.activity, e.minutes, e.day]);
  expect({ intent: heard.intent, entries: got }).toEqual({ intent, entries: entries.map(([a, m, d = "today"]) => [a, m, d]) });
  expect(heard).toMatchObject(more);
}, 300_000);
