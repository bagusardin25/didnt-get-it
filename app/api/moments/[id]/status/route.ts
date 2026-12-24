import { after } from "next/server";
import { answer, bodyOf, deviceOf, uuid } from "@/server/http";
import { tellAuthor } from "@/server/push";
import { setStatus } from "@/server/store";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = (request: Request, { params }: Ctx) =>
  answer(async (db) => {
    const device = deviceOf(request);
    const { status, helpedBy } = await bodyOf(request);
    const { thanked } = await setStatus(db, (await params).id, device, status, helpedBy ? uuid(helpedBy) : undefined);
    if (thanked) after(() => tellAuthor(db, thanked).catch(console.error));
  });
