import type { Heard } from "@/lib/conversation";
import { listen, reason, understand, type Turn } from "@/lib/sarvam";
import { Refused } from "@/lib/server/people";
import { countVisit } from "@/lib/server/visits";
import type { Lang } from "@/lib/types";

const MAX_BYTES = 2_000_000; // 25 seconds is far smaller

/** A recording in, its meaning out. Nothing is stored or logged. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  const lang = form?.get("lang") as Lang;
  if (!(audio instanceof Blob) || !audio.size || audio.size > MAX_BYTES || !["en", "hi", "kn"].includes(lang)) {
    return new Response(null, { status: 400 });
  }
  try {
    await countVisit(request, "voice");
    const text = await listen(audio, lang);
    const heard: Heard = text
      ? await understand(text, readHistory(form!.get("history")))
      : { text, intent: "silence", entries: [], activity: null, period: "today" };
    return Response.json(heard);
  } catch (error) {
    if (error instanceof Refused) return new Response(null, { status: error.status });
    console.error("voice failed:", reason(error));
    return new Response(null, { status: 502 });
  }
}

function readHistory(value: FormDataEntryValue | null): Turn[] {
  try {
    return (JSON.parse(String(value)) as Turn[])
      .slice(-2)
      .map((t) => ({ you: String(t.you).slice(0, 500), kadam: String(t.kadam).slice(0, 500) }));
  } catch {
    return [];
  }
}
