import { answer, bodyOf, deviceOf } from "@/server/http";
import { ask } from "@/server/store";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = (request: Request, { params }: Ctx) =>
  answer(async (db) => {
    const { words, followUp } = await bodyOf(request);
    return ask(db, (await params).id, deviceOf(request), words, followUp === true);
  });
