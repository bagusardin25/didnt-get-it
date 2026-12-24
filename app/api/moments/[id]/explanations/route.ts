import { answer, bodyOf, deviceOf, mediaOf, uuid } from "@/server/http";
import { explain } from "@/server/store";

type Ctx = { params: Promise<{ id: string }> };

export const POST = (request: Request, { params }: Ctx) =>
  answer(async (db) => {
    const device = deviceOf(request);
    const body = await bodyOf(request);
    return explain(db, (await params).id, device, {
      id: uuid(body.id),
      text: body.text,
      photo: mediaOf(body.photo),
      voice: mediaOf(body.voice),
      voiceSeconds: body.voiceSeconds,
    });
  });
