import { answer, bodyOf, networkOf } from "@/server/http";
import { createCourse } from "@/server/store";

export const POST = (request: Request) =>
  answer(async (db) => createCourse(db, (await bodyOf(request)).name, networkOf(request)));
