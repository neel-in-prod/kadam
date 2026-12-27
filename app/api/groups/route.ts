import { createGroup, listGroups, readNewGroup } from "@/lib/server/groups";
import { body, enrol, handle, readProfile, whoAmI } from "@/lib/server/people";

export const GET = () => handle(async () => listGroups(await whoAmI()));

export const POST = (request: Request) =>
  handle(async () => {
    const data = await body(request);
    const group = readNewGroup(data);
    return createGroup(await enrol(readProfile(data.profile)), group);
  });
