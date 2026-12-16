import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import type { Who } from "./types";

export const COOKIE = "mr_session";
export const SESSION_MS = 60 * 60 * 1000; // login expires after 1 hour
const IDS: Who[] = ["a", "b", "c", "d"];
// a and b are the two friends who share the "Together" ledger. c and d are optional solo guests.
export const MEMBERS: Who[] = ["a", "b"];
export const names: Record<Who, string> = {
  a: process.env.NAME_A || "Me",
  b: process.env.NAME_B || "Friend",
  c: process.env.NAME_C || "Guest 1",
  d: process.env.NAME_D || "Guest 2",
};

const sign = (v: string) => {
  const secret = process.env.AUTH_SECRET || (process.env.NODE_ENV === "production" ? "" : "dev-secret-change-me");
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return createHmac("sha256", secret).update(v).digest("hex");
};
const same = (x: string, y: string) =>
  x.length === y.length && timingSafeEqual(Buffer.from(x), Buffer.from(y));

export function makeToken(w: Who) {
  const exp = Date.now() + SESSION_MS;
  return `${w}.${exp}.${sign(`${w}.${exp}`)}`;
}

export function checkLogin(pw: string): Who | null {
  for (const id of IDS) {
    const p = process.env[`PASSWORD_${id.toUpperCase()}`];
    if (p && same(pw, p)) return id;
  }
  return null;
}

export async function getUser(): Promise<Who | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const [w, exp, s] = t.split(".");
  if (!IDS.includes(w as Who) || !exp || !s || Number(exp) < Date.now() || !same(s, sign(`${w}.${exp}`))) return null;
  return w as Who;
}
