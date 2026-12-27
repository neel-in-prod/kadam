import { PAGE } from "@/lib/community";
import { translateMessages } from "@/lib/server/groups";
import { body, handle, needMe, Refused } from "@/lib/server/people";
import type { Lang } from "@/lib/types";

export const POST = (request: Request, { params }: { params: Promise<{ key: string }> }) =>
  handle(async () => {
    const { ids, lang } = (await body(request)) as { ids: number[]; lang: Lang };
    const ok = Array.isArray(ids) && ids.length <= PAGE && ids.every(Number.isInteger) && ["en", "hi", "kn"].includes(lang);
    if (!ok) throw new Refused("invalid", 400);
    return translateMessages(await needMe(), (await params).key, lang, ids);
  });
