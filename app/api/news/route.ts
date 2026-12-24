import { answer, deviceOf } from "@/server/http";
import { news } from "@/server/store";

/** What changed for this phone, in every class it has saved. */
export const GET = (request: Request) =>
  answer(async (db) => {
    const codes = (new URL(request.url).searchParams.get("classes") ?? "").split(",").filter(Boolean);
    return { classes: await news(db, codes, deviceOf(request)) };
  });
