import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { clean, getItems, rate, saveItems } from "@/lib/db";
import { resolveSpace } from "@/lib/space";

type Ctx = { params: Promise<{ id: string }> };
const deny = () => NextResponse.json({ error: "Not allowed" }, { status: 401 });
const forbid = () => NextResponse.json({ error: "Not allowed" }, { status: 403 });
const today = () => new Date().toISOString().slice(0, 10);

export async function PATCH(req: Request, { params }: Ctx) {
  const who = await getUser();
  if (!who) return deny();
  const { id } = await params;
  const b = await req.json();
  const sp = resolveSpace(b.space, who);
  if (!sp) return forbid();
  const list = await getItems(sp.libKey);
  const i = list.findIndex((m) => m.id === id);
  if (i < 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const m = list[i];
  const next = { ...m, ...clean({ ...m, ...b }) };
  if (!next.title) return NextResponse.json({ error: "Title is required" }, { status: 400 });
  if (b.status === "watched" || b.status === "watchlist") next.status = b.status;
  if ("watchedOn" in b) next.watchedOn = String(b.watchedOn || "").slice(0, 10);
  if ("rating" in b) {
    next.ratings = { ...m.ratings, [sp.slot]: rate(b.rating) }; // only ever your own rating
    if (next.ratings[sp.slot] !== null) next.status = "watched";
  }
  if (next.status === "watched" && !next.watchedOn) next.watchedOn = today();
  list[i] = next;
  await saveItems(list, sp.libKey);
  return NextResponse.json(next);
}

export async function DELETE(req: Request, { params }: Ctx) {
  const who = await getUser();
  if (!who) return deny();
  const sp = resolveSpace(new URL(req.url).searchParams.get("space"), who);
  if (!sp) return forbid();
  const { id } = await params;
  await saveItems((await getItems(sp.libKey)).filter((m) => m.id !== id), sp.libKey);
  return NextResponse.json({ ok: true });
}
