import { deleteMessage, dismissReport, readMessages, reportMessage, sendMessage } from "@/lib/server/groups";
import { body, handle, needMe, Refused } from "@/lib/server/people";
import type { Lang } from "@/lib/types";

type Context = { params: Promise<{ key: string }> };

function readLang(value: unknown): Lang {
  if (!["en", "hi", "kn"].includes(value as Lang)) throw new Refused("invalid", 400);
  return value as Lang;
}

export const GET = (request: Request, { params }: Context) =>
  handle(async () => {
    const search = new URL(request.url).searchParams;
    const before = Number(search.get("before"));
    return readMessages(await needMe(), (await params).key, readLang(search.get("lang")), Number.isInteger(before) && before > 0 ? before : undefined);
  });

export const POST = (request: Request, { params }: Context) =>
  handle(async () => {
    const data = await body(request);
    const [me, { key }] = [await needMe(), await params];
    if (data.action === "send") return sendMessage(me, key, readLang(data.lang), data.text);
    const id = data.id as number;
    const run = { delete: deleteMessage, report: reportMessage, keep: dismissReport }[data.action as "delete"];
    if (!run || !Number.isInteger(id)) throw new Refused("invalid", 400);
    return run(me, key, id);
  });
