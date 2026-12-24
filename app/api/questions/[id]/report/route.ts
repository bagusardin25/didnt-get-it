import { answer, deviceOf } from "@/server/http";
import { reportQuestion } from "@/server/store";

type Ctx = { params: Promise<{ id: string }> };

export const POST = (request: Request, { params }: Ctx) =>
  answer(async (db) => reportQuestion(db, (await params).id, deviceOf(request)));
