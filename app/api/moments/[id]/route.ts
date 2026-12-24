import { answer, deviceOf } from "@/server/http";
import { getMoment, undo } from "@/server/store";

type Ctx = { params: Promise<{ id: string }> };

export const GET = (request: Request, { params }: Ctx) =>
  answer(async (db) => getMoment(db, (await params).id, deviceOf(request)));

/** Takes back my own taps here. Other people's marks stay. */
export const DELETE = (request: Request, { params }: Ctx) =>
  answer(async (db) => undo(db, (await params).id, deviceOf(request)));
