import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { clean, getItems, rate, saveItems } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };
const deny = () => NextResponse.json({ error: "Not allowed" }, { status: 401 });
const today = () => new Date().toISOString().slice(0, 10);

export async function PATCH(req: Request, { params }: Ctx) {
  const who = await getUser();
  if (!who) return deny();
  const { id } = await params;
  const b = await req.json();
  const list = await getItems();
  const i = list.findIndex((m) => m.id === id);
  if (i < 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const m = list[i];
  const next = { ...m, ...clean({ ...m, ...b }) };
  if (!next.title) return NextResponse.json({ error: "Title is required" }, { status: 400 });
  if (b.status === "watched" || b.status === "watchlist") next.status = b.status;
  if ("watchedOn" in b) next.watchedOn = String(b.watchedOn || "").slice(0, 10);
  if ("rating" in b) {
    next.ratings = { ...m.ratings, [who]: rate(b.rating) }; // only ever your own rating
    if (next.ratings[who] !== null) next.status = "watched";
  }
  if (next.status === "watched" && !next.watchedOn) next.watchedOn = today();
  list[i] = next;
  await saveItems(list);
  return NextResponse.json(next);
}

export async function DELETE(_: Request, { params }: Ctx) {
  if (!(await getUser())) return deny();
  const { id } = await params;
  await saveItems((await getItems()).filter((m) => m.id !== id));
  return NextResponse.json({ ok: true });
}
