import { answer, deviceOf } from "@/server/http";
import { removeExplanation } from "@/server/store";

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = (request: Request, { params }: Ctx) =>
  answer(async (db) => removeExplanation(db, (await params).id, deviceOf(request)));
