import { answer, dayOf, deviceOf } from "@/server/http";
import { afterClass } from "@/server/store";

type Ctx = { params: Promise<{ code: string }> };

export const GET = (request: Request, { params }: Ctx) =>
  answer(async (db) => afterClass(db, (await params).code, deviceOf(request), dayOf(request)));
