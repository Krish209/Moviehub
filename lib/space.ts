import { MEMBERS } from "./auth";
import type { Slot, Who } from "./types";

// "together" is the shared ledger (only a and b). "mine" is a private list for whoever is signed in.
// The client only names the space; the server decides what the signed-in person may open.
export function resolveSpace(raw: unknown, who: Who): { id: string; libKey: string; slot: Slot } | null {
  if (raw === "mine") return { id: `u:${who}`, libKey: `library:u:${who}`, slot: "a" };
  if (MEMBERS.includes(who)) return { id: "together", libKey: "library", slot: who as Slot };
  return null;
}
