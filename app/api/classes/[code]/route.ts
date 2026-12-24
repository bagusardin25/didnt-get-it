import { answer } from "@/server/http";
import { getCourse } from "@/server/store";

type Ctx = { params: Promise<{ code: string }> };

export const GET = (_: Request, { params }: Ctx) => answer(async (db) => getCourse(db, (await params).code));
