import { answer, deviceOf } from "@/server/http";
import { listStillLost } from "@/server/store";

type Ctx = { params: Promise<{ code: string }> };

export const GET = (request: Request, { params }: Ctx) =>
  answer(async (db) => listStillLost(db, (await params).code, deviceOf(request)));
