import { hasNews, leaderboard } from "@/lib/server/groups";
import { body, handle, readProfile, saveProfile, whoAmI } from "@/lib/server/people";

/** Everyone in this person's groups. It takes their own streak first, so they see it at once. */
export const POST = (request: Request) =>
  handle(async () => {
    const me = await whoAmI();
    if (!me || !(await hasNews(me)).inGroup) return [];
    await saveProfile(me, readProfile((await body(request)).profile));
    return leaderboard(me);
  });
