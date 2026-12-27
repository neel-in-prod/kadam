import { createGroup, myGroups, readNewGroup } from "@/lib/server/groups";
import { body, enrol, handle, readProfile, whoAmI } from "@/lib/server/people";

export const GET = () => handle(async () => myGroups(await whoAmI()));

export const POST = (request: Request) =>
  handle(async () => {
    const data = await body(request);
    const group = readNewGroup(data);
    return createGroup(await enrol(readProfile(data.profile)), group);
  });
