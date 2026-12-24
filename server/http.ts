import { getDb, type Db } from "./db.ts";
import { Refused, type MediaInput } from "./store.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Room for one shrunken photo and a minute of voice. */
const MAX_BODY = 3_500_000;

export type Body = Record<string, unknown>;

/** The random id a phone made for itself. It is never sent to other phones. */
export function deviceOf(request: Request): string {
  const device = request.headers.get("x-device") ?? "";
  if (!UUID.test(device)) throw new Refused(400, "Missing phone id");
  return device;
}

export function uuid(value: unknown): string {
  if (typeof value !== "string" || !UUID.test(value)) throw new Refused(400, "Bad id");
  return value;
}

export async function bodyOf(request: Request): Promise<Body> {
  const text = await request.text();
  if (text.length > MAX_BODY) throw new Refused(413, "That file is too big");
  try {
    const body: unknown = JSON.parse(text);
    if (body && typeof body === "object") return body as Body;
  } catch {
    // Falls through to the refusal below.
  }
  throw new Refused(400, "Bad request");
}

/** Accepts "data:image/jpeg;base64,..." */
export function mediaOf(value: unknown): MediaInput | undefined {
  if (value === undefined || value === null) return undefined;
  const match = typeof value === "string" && /^data:([\w/+.-]+)(?:;[\w=.,-]+)*;base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!match) throw new Refused(400, "Bad file");
  return { mime: match[1], base64: match[2] };
}

export async function answer(run: (db: Db) => Promise<unknown>): Promise<Response> {
  try {
    const result = await run(await getDb());
    if (result instanceof Response) return result;
    return Response.json(result ?? { ok: true }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof Refused) return Response.json({ error: error.message }, { status: error.status });
    console.error(error);
    return Response.json({ error: "Something broke on our side" }, { status: 500 });
  }
}
