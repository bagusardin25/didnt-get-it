import { answer, bodyOf, deviceOf, mediaOf, uuid } from "@/server/http";
import { tap } from "@/server/store";

type Ctx = { params: Promise<{ code: string }> };

export const POST = (request: Request, { params }: Ctx) =>
  answer(async (db) => {
    const device = deviceOf(request);
    const body = await bodyOf(request);
    return tap(db, (await params).code, device, {
      id: uuid(body.id),
      at: String(body.at),
      day: String(body.day),
      photo: mediaOf(body.photo),
    });
  });
