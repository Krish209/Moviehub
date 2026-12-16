"use client";
import { useCallback, useEffect, useState } from "react";
import type { Who } from "@/lib/types";
import { PencilIcon, SendIcon, TrashIcon } from "./Cards";

type C = { id: string; who: Who; text: string; createdAt: number; editedAt?: number; deleted?: boolean };
const fmt = (ms: number) =>
  new Date(ms).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
const JSON_H = { "Content-Type": "application/json" };

const tone: Record<Who, string> = { a: "text-marigold", b: "text-mint", c: "text-sky-300", d: "text-pink-300" };

export default function Comments({ mediaKey, who, names, space }: { mediaKey: string; who: Who; names: Record<Who, string>; space: string }) {
  const [list, setList] = useState<C[] | null>(null);
  const [text, setText] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/comments?key=${mediaKey}&space=${space}`);
      const d = await r.json();
      if (r.ok) setList(d.comments);
    } catch { /* ignore, next poll retries */ }
  }, [mediaKey, space]);

  useEffect(() => {
    setList(null); setEditId(null); setText("");
    load();
    const t = setInterval(load, 20000); // pick up your friend's new comments
    return () => clearInterval(t);
  }, [load]);

  async function call(method: string, body: object) {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/comments", { method, headers: JSON_H, body: JSON.stringify({ key: mediaKey, space, ...body }) });
      const d = await r.json();
      if (r.ok) { setList(d.comments); return true; }
      setErr(d.error || "Something went wrong");
    } catch { setErr("Could not reach the server"); }
    finally { setBusy(false); }
    return false;
  }
  async function send() {
    if (!text.trim() || busy) return;
    if (await call("POST", { text })) setText("");
  }
  async function saveEdit() {
    if (!editId || !editText.trim() || busy) return;
    if (await call("PATCH", { id: editId, text: editText })) setEditId(null);
  }
  const remove = (id: string) => { if (confirm("Delete this comment?")) call("DELETE", { id }); };
  const count = list?.filter((c) => !c.deleted).length ?? 0;
  const enter = (fn: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); fn(); } };

  return (
    <div className="max-w-3xl">
      <p className="mb-4 -mt-2 text-sm text-white/50">{list ? `${count} comment${count === 1 ? "" : "s"}, oldest first` : "Loading…"}</p>

      <div className="space-y-5">
        {list && list.length === 0 && <p className="rounded-2xl border border-dashed border-white/15 px-4 py-6 text-center text-white/50">No comments yet. Start the conversation.</p>}
        {list?.map((c) => {
          const mine = c.who === who;
          return (
            <div key={c.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className="max-w-[88%] sm:max-w-[75%]">
                <div className={`mb-1 flex flex-wrap items-center gap-x-2 text-xs text-white/50 ${mine ? "justify-end" : ""}`}>
                  <span className={`font-semibold ${tone[c.who]}`}>{mine ? "You" : names[c.who]}</span>
                  <span>{fmt(c.createdAt)}</span>
                  {c.editedAt && !c.deleted && <span className="italic">edited</span>}
                </div>
                {editId === c.id ? (
                  <div>
                    <textarea autoFocus rows={3} value={editText} onChange={(e) => setEditText(e.target.value)} onKeyDown={enter(saveEdit)} maxLength={1000} className="inp" />
                    <div className="mt-2 flex justify-end gap-2 text-sm">
                      <button onClick={() => setEditId(null)} className="rounded-lg px-3 py-1.5 text-white/70 hover:bg-white/10">Cancel</button>
                      <button onClick={saveEdit} disabled={busy || !editText.trim()} className="rounded-lg bg-marigold px-3 py-1.5 font-semibold text-ink disabled:opacity-50">Save</button>
                    </div>
                  </div>
                ) : (
                  <div className={`whitespace-pre-wrap break-words rounded-2xl border px-4 py-2.5 leading-relaxed ${
                    c.deleted ? "border-dashed border-white/15 italic text-white/45"
                    : mine ? "rounded-br-md border-marigold/30 bg-marigold/15" : "rounded-bl-md border-mint/25 bg-mint/10"}`}>
                    {c.deleted ? "This comment was deleted" : c.text}
                  </div>
                )}
                {mine && !c.deleted && editId !== c.id && (
                  <div className="mt-1.5 flex justify-end gap-1">
                    <button onClick={() => { setEditId(c.id); setEditText(c.text); }} aria-label="Edit comment" title="Edit" className="grid size-8 place-items-center rounded-full text-white/45 transition hover:bg-white/10 hover:text-white"><PencilIcon className="size-4" /></button>
                    <button onClick={() => remove(c.id)} aria-label="Delete comment" title="Delete" className="grid size-8 place-items-center rounded-full text-white/45 transition hover:bg-rose-400/10 hover:text-rose-300"><TrashIcon className="size-4" /></button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex items-end gap-2">
        <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={enter(send)} maxLength={1000}
          placeholder="Write a comment…" aria-label="Write a comment" className="inp min-h-[3.25rem] flex-1 resize-none" />
        <button onClick={send} disabled={busy || !text.trim()} aria-label="Send comment"
          className="grid size-[3.25rem] shrink-0 place-items-center rounded-xl bg-marigold text-ink transition hover:brightness-110 disabled:opacity-40">
          <SendIcon className="size-5" />
        </button>
      </div>
      {err && <p role="alert" className="mt-2 text-sm text-rose-300">{err}</p>}
    </div>
  );
}
