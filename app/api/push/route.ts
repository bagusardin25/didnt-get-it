import { answer, bodyOf, deviceOf } from "@/server/http";
import { pushKeys, subscribe, unsubscribe } from "@/server/push";

export const GET = () => answer(async (db) => ({ key: (await pushKeys(db)).publicKey }));

export const POST = (request: Request) =>
  answer(async (db) => subscribe(db, deviceOf(request), await bodyOf(request)));

export const DELETE = (request: Request) => answer(async (db) => unsubscribe(db, deviceOf(request)));
