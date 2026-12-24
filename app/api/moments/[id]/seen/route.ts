import { answer, deviceOf } from "@/server/http";
import { markSeen } from "@/server/store";

type Ctx = { params: Promise<{ id: string }> };

export const POST = (request: Request, { params }: Ctx) =>
  answer(async (db) => markSeen(db, (await params).id, deviceOf(request)));
