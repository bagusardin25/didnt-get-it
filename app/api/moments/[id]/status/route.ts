import { answer, bodyOf, deviceOf } from "@/server/http";
import { setStatus } from "@/server/store";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = (request: Request, { params }: Ctx) =>
  answer(async (db) => setStatus(db, (await params).id, deviceOf(request), (await bodyOf(request)).status));
