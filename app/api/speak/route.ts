import { readSay } from "@/lib/conversation";
import { reason, speak } from "@/lib/sarvam";
import { Refused } from "@/lib/server/people";
import { countVisit } from "@/lib/server/visits";
import type { Lang } from "@/lib/types";
import { replyText } from "@/messages/replies";

/** Speaks one of Kadam's own replies. It takes facts, not text, so it can't be made to say anything else. */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const lang = query.get("lang") as Lang;
  const say = readSay(query.get("say") ?? "");
  if (!say || !["en", "hi", "kn"].includes(lang)) return new Response(null, { status: 400 });
  try {
    await countVisit(request, "speak");
    // Bulbul performs this tag instead of reading it. Only for greetings and a complete ring.
    const happy = ["welcome", "hello"].includes(say.key) || (["added", "timeUp"].includes(say.key) && "left" in say && say.left === 0);
    const audio = await speak((happy ? "<happy>" : "") + replyText(lang, say), lang);
    return new Response(new Uint8Array(audio), {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=86400" },
    });
  } catch (error) {
    if (error instanceof Refused) return new Response(null, { status: error.status });
    console.error("speak failed:", reason(error));
    return new Response(null, { status: 502 });
  }
}
