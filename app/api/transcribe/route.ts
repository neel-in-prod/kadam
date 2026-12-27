import { hasNews } from "@/lib/server/groups";
import { handle, needMe, Refused, spend } from "@/lib/server/people";
import { listen } from "@/lib/sarvam";
import type { Lang } from "@/lib/types";

const MAX_BYTES = 2_000_000; // 25 seconds is far smaller

/** Turns a spoken chat message into text for the sender to check. The recording isn't kept. */
export const POST = (request: Request) =>
  handle(async () => {
    const me = await needMe();
    const form = await request.formData().catch(() => null);
    const audio = form?.get("audio");
    const lang = form?.get("lang") as Lang;
    if (!(audio instanceof Blob) || !audio.size || audio.size > MAX_BYTES || !["en", "hi", "kn"].includes(lang)) throw new Refused("invalid", 400);
    if (!(await hasNews(me)).inGroup) throw new Refused("gone", 404);
    await spend(me, "listen", 50, 1000);
    return { text: await listen(audio, lang) };
  });
