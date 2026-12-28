import { PARTS, type Part } from "@/lib/conversation";
import { GUIDES } from "@/lib/guides";
import type { Lang } from "@/lib/types";
import { PART } from "./replies";

/** How people ask for one of our videos by name, and for one that suits a part of the body. */
const ASK: Record<Lang, { guide: (name: string) => string; part: (part: string, yoga: boolean) => string }> = {
  en: { guide: (name) => `Show me ${name}`, part: (part, yoga) => `Show some ${yoga ? "yoga" : "exercise"} for ${part.replace("your", "my")}` },
  hi: { guide: (name) => `${name} दिखाओ`, part: (part, yoga) => `${part} के लिए ${yoga ? "योग" : "व्यायाम"} दिखाओ` },
  kn: { guide: (name) => `${name} ತೋರಿಸಿ`, part: (part, yoga) => `${part} ${yoga ? "ಯೋಗ" : "ವ್ಯಾಯಾಮ"} ತೋರಿಸಿ` },
  mr: { guide: (name) => `${name} दाखवा`, part: (part, yoga) => `${part} ${yoga ? "योग" : "व्यायाम"} दाखवा` },
  gu: { guide: (name) => `${name} બતાવો`, part: (part, yoga) => `${part} ${yoga ? "યોગાસન" : "કસરત"} બતાવો` },
};

/** What the mic suggests saying: every video and every part of the body Kadam has something for, mixed. */
export function examples(lang: Lang): string[] {
  const { guide, part } = ASK[lang];
  const parts = (Object.keys(PARTS) as Part[]).map((p) => part(PART[lang][p], !("exercise" in PARTS[p])));
  const guides = GUIDES.map((g) => guide(g.name[lang]));
  return parts.flatMap((p, i) => [p, ...guides.filter((_, at) => at % parts.length === i)]);
}
