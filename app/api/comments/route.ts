import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { kvGet, kvSet } from "@/lib/db";
import { resolveSpace } from "@/lib/space";
import type { Who } from "@/lib/types";

type C = { id: string; who: Who; text: string; createdAt: number; editedAt?: number; deleted?: boolean };
const okKey = (k: unknown): k is string => typeof k === "string" && /^(movie|tv)-\d+$/.test(k);
const clean = (t: unknown) => String(t ?? "").trim().slice(0, 1000);
type Sp = { id: string };
const ck = (sp: Sp, k: string) => (sp.id === "together" ? `comments:${k}` : `comments:${sp.id}:${k}`);
const load = async (sp: Sp, k: string) => (await kvGet<C[]>(ck(sp, k))) ?? [];
const save = (sp: Sp, k: string, l: C[]) => kvSet(ck(sp, k), l);
const json = (comments: C[]) => NextResponse.json({ comments });
const err = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET(req: Request) {
  const who = await getUser();
  if (!who) return err("Not allowed", 401);
  const q = new URL(req.url).searchParams;
  const key = q.get("key");
  const sp = resolveSpace(q.get("space"), who);
  if (!sp) return err("Not allowed", 403);
  if (!okKey(key)) return err("Bad request", 400);
  return json(await load(sp, key));
}

export async function POST(req: Request) {
  const who = await getUser();
  if (!who) return err("Not allowed", 401);
  const b = await req.json().catch(() => ({}));
  const sp = resolveSpace(b.space, who);
  if (!sp) return err("Not allowed", 403);
  const text = clean(b.text);
  if (!okKey(b.key) || !text) return err("Write something first", 400);
  const list = await load(sp, b.key);
  if (list.length >= 500) return err("This thread is full", 400);
  list.push({ id: crypto.randomUUID(), who, text, createdAt: Date.now() });
  await save(sp, b.key, list);
  return json(list);
}

export async function PATCH(req: Request) {
  const who = await getUser();
  if (!who) return err("Not allowed", 401);
  const b = await req.json().catch(() => ({}));
  const sp = resolveSpace(b.space, who);
  if (!sp) return err("Not allowed", 403);
  const text = clean(b.text);
  if (!okKey(b.key) || !text) return err("Bad request", 400);
  const list = await load(sp, b.key);
  const c = list.find((x) => x.id === b.id);
  if (!c) return err("Not found", 404);
  if (c.who !== who) return err("You can only edit your own comments", 403);
  if (c.deleted) return err("This comment was deleted", 400);
  c.text = text;
  c.editedAt = Date.now();
  await save(sp, b.key, list);
  return json(list);
}

export async function DELETE(req: Request) {
  const who = await getUser();
  if (!who) return err("Not allowed", 401);
  const b = await req.json().catch(() => ({}));
  const sp = resolveSpace(b.space, who);
  if (!sp) return err("Not allowed", 403);
  if (!okKey(b.key)) return err("Bad request", 400);
  const list = await load(sp, b.key);
  const c = list.find((x) => x.id === b.id);
  if (!c) return err("Not found", 404);
  if (c.who !== who) return err("You can only delete your own comments", 403);
  c.deleted = true; // keep the slot so the thread still reads in order
  c.text = "";
  await save(sp, b.key, list);
  return json(list);
}
