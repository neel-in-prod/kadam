import { groupsNear, readPosition } from "@/lib/server/groups";
import { body, handle, whoAmI } from "@/lib/server/people";

/** Public groups around a position. It is used for this answer only and never saved. */
export const POST = (request: Request) => handle(async () => groupsNear(await whoAmI(), readPosition(await body(request))));
