import { answer, deviceOf } from "@/server/http";
import { listDay, Refused } from "@/server/store";

type Ctx = { params: Promise<{ code: string }> };

export const GET = (request: Request, { params }: Ctx) =>
  answer(async (db) => {
    const day = new URL(request.url).searchParams.get("day") ?? undefined;
    if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Refused(400, "Bad day");
    return listDay(db, (await params).code, deviceOf(request), day);
  });
