import { hasNews } from "@/lib/server/groups";
import { body, handle, needMe, readProfile, saveProfile } from "@/lib/server/people";

/** Updates what the groups see about this person, and says if there is something new for them. */
export const POST = (request: Request) =>
  handle(async () => {
    const me = await needMe();
    const status = await hasNews(me);
    if (status.inGroup) await saveProfile(me, readProfile((await body(request)).profile));
    return status;
  });
