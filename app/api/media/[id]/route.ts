import { answer } from "@/server/http";
import { getMedia } from "@/server/store";

type Ctx = { params: Promise<{ id: string }> };

export const GET = (_: Request, { params }: Ctx) =>
  answer(async (db) => {
    const { mime, base64 } = await getMedia(db, (await params).id);
    return new Response(Buffer.from(base64, "base64"), {
      headers: {
        "content-type": mime,
        "cache-control": "private, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'",
      },
    });
  });
