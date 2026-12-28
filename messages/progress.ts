import { distance } from "@/lib/progress";
import type { Lang } from "@/lib/types";

export function estimated(lang: Lang, steps: number) {
  const { value, km } = distance(steps);
  const n = value.toLocaleString(lang + "-IN");
  return {
    en: `About ${n} ${km ? "kilometres" : n === "1" ? "metre" : "metres"}`,
    hi: `लगभग ${n} ${km ? "किलोमीटर" : "मीटर"}`,
    kn: `ಸುಮಾರು ${n} ${km ? "ಕಿಲೋಮೀಟರ್" : "ಮೀಟರ್"}`,
  }[lang];
}

export const garden = {
  en: {
    title: "My plant",
    days: (n: number) => `${n} active ${n === 1 ? "day" : "days"}`,
    next: (n: number) => n ? `${n} more active ${n === 1 ? "day" : "days"} to grow again` : "Fully grown!",
    tip: "Each active day counts once. Rest days keep your plant as it is.",
    ask: "Try asking the microphone “How far did I walk this week?”",
    estimate: "Walking distance assumes 70 cm per step.",
  },
  hi: {
    title: "मेरा पौधा",
    days: (n: number) => `${n} दिन सक्रिय`,
    next: (n: number) => n ? `${n} दिन और सक्रिय रहने पर पौधा बढ़ेगा` : "पौधा पूरा बढ़ गया!",
    tip: "हर सक्रिय दिन एक बार गिना जाता है। आराम करने से पौधा छोटा नहीं होता।",
    ask: "माइक पर पूछें “इस हफ़्ते मैंने कितनी दूरी तय की?”",
    estimate: "दूरी का अनुमान हर कदम को 70 सेमी मानकर लगाया जाता है।",
  },
  kn: {
    title: "ನನ್ನ ಗಿಡ",
    days: (n: number) => `${n} ಸಕ್ರಿಯ ದಿನಗಳು`,
    next: (n: number) => n ? `ಇನ್ನೂ ${n} ದಿನ ಸಕ್ರಿಯವಾಗಿದ್ದರೆ ಗಿಡ ಬೆಳೆಯುತ್ತದೆ` : "ಗಿಡ ಪೂರ್ತಿ ಬೆಳೆದಿದೆ!",
    tip: "ಪ್ರತಿ ಸಕ್ರಿಯ ದಿನವನ್ನು ಒಮ್ಮೆ ಎಣಿಸಲಾಗುತ್ತದೆ. ವಿಶ್ರಾಂತಿ ದಿನಗಳಲ್ಲಿ ಗಿಡ ಹಾಗೆಯೇ ಇರುತ್ತದೆ.",
    ask: "ಮೈಕ್‌ನಲ್ಲಿ “ಈ ವಾರ ನಾನು ಎಷ್ಟು ದೂರ ನಡೆದೆ?” ಎಂದು ಕೇಳಿ.",
    estimate: "ಪ್ರತಿ ಹೆಜ್ಜೆಗೆ 70 ಸೆಂ.ಮೀ. ಎಂದು ದೂರವನ್ನು ಅಂದಾಜಿಸಲಾಗಿದೆ.",
  },
};
