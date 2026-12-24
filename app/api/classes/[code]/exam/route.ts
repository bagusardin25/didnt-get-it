import { answer, deviceOf } from "@/server/http";
import { examList } from "@/server/store";

type Ctx = { params: Promise<{ code: string }> };

export const GET = (request: Request, { params }: Ctx) =>
  answer(async (db) => examList(db, (await params).code, deviceOf(request)));
