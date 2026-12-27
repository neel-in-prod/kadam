import type { GroupAction } from "@/lib/community";
import { act, groupDetails } from "@/lib/server/groups";
import { body, enrol, handle, needMe, readProfile, whoAmI } from "@/lib/server/people";

type Context = { params: Promise<{ key: string }> };

export const GET = (_: Request, { params }: Context) => handle(async () => groupDetails(await whoAmI(), (await params).key));

export const POST = (request: Request, { params }: Context) =>
  handle(async () => {
    const data = await body(request);
    // Asking to join is the first thing many people do here, so it also gives the phone its hidden ID.
    const me = data.action === "ask" ? await enrol(readProfile(data.profile)) : await needMe();
    return act(me, (await params).key, data.action as GroupAction, String(data.person ?? ""));
  });
