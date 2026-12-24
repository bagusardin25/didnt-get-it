import { answer, deviceOf } from "@/server/http";
import { join } from "@/server/store";

type Ctx = { params: Promise<{ id: string }> };

export const POST = (request: Request, { params }: Ctx) =>
  answer(async (db) => join(db, (await params).id, deviceOf(request)));
