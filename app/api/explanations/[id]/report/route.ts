import { answer, deviceOf } from "@/server/http";
import { report } from "@/server/store";

type Ctx = { params: Promise<{ id: string }> };

export const POST = (request: Request, { params }: Ctx) =>
  answer(async (db) => report(db, (await params).id, deviceOf(request)));
