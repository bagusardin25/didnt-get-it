import { cache } from "react";
import { getDb } from "./db.ts";
import { preview } from "./store.ts";

/** What a link shows in a chat. A broken link still opens, so problems only mean a plainer preview. */
export const linkPreview = cache(async (code: string, momentId?: string) => {
  try {
    return await preview(await getDb(), code, momentId);
  } catch {
    return undefined;
  }
});
