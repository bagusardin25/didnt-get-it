import { answer, deviceOf } from "@/server/http";
import { enter } from "@/server/store";

type Ctx = { params: Promise<{ code: string }> };

export const POST = (request: Request, { params }: Ctx) =>
  answer(async (db) => enter(db, (await params).code, deviceOf(request)));
