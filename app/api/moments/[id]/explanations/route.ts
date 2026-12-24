import { after } from "next/server";
import { answer, bodyOf, deviceOf, mediaOf, uuid } from "@/server/http";
import { tellLost } from "@/server/push";
import { explain } from "@/server/store";

type Ctx = { params: Promise<{ id: string }> };

export const POST = (request: Request, { params }: Ctx) =>
  answer(async (db) => {
    const device = deviceOf(request);
    const { id } = await params;
    const body = await bodyOf(request);
    const { added } = await explain(db, id, device, {
      id: uuid(body.id),
      text: body.text,
      photo: mediaOf(body.photo),
      voice: mediaOf(body.voice),
      voiceSeconds: body.voiceSeconds,
    });
    if (added) after(() => tellLost(db, id, device).catch(console.error));
  });
