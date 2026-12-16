"use client";
import { useEffect, useRef, useState } from "react";
import type { Result } from "@/lib/types";
import { ChatIcon, Logo, SendIcon, TrashIcon, XIcon } from "./Cards";

type Msg = { id: number; role: "user" | "bot"; text: string; picks?: Result[]; time: number };
const GREET = "Hi! I'm Reel Buddy. Ask me for a recommendation, what to watch tonight, or anything about a movie, show or anime.";
const CHIPS = ["What should we watch tonight?", "Recommend a thriller", "Best anime to start", "Something funny"];
const hello = (): Msg[] => [{ id: 0, role: "bot", text: GREET, time: Date.now() }];
const time = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });

function Rich({ text }: { text: string }) {
  return <>{text.split("**").map((p, i) => (i % 2 ? <strong key={i} className="font-semibold text-white">{p}</strong> : <span key={i}>{p}</span>))}</>;
}

export default function ChatBot({ onOpen, space }: { onOpen: (r: Result) => void; space: string }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>(hello);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, loading, open]);
  useEffect(() => { if (open) box.current?.focus(); }, [open]);

  async function send(raw: string) {
    const t = raw.trim();
    if (!t || loading) return;
    const history = msgs.slice(1).slice(-8).map((m) => ({ role: m.role, text: m.text }));
    setMsgs((p) => [...p, { id: Date.now(), role: "user", text: t, time: Date.now() }]);
    setInput("");
    setLoading(true);
    let bot: Msg;
    try {
      const r = await fetch("/api/chatbot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: t, history, space }) });
      const d = await r.json();
      bot = { id: Date.now() + 1, role: "bot", text: r.ok ? d.reply : d.error || "Something went wrong.", picks: r.ok ? d.picks : undefined, time: Date.now() };
    } catch {
      bot = { id: Date.now() + 1, role: "bot", text: "I couldn't reach the server. Please try again.", time: Date.now() };
    }
    setMsgs((p) => [...p, bot]);
    setLoading(false);
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} aria-label="Open Reel Buddy chat"
        className="fixed bottom-4 right-4 z-[45] grid size-14 place-items-center rounded-full bg-gradient-to-br from-marigold to-mint text-ink shadow-2xl shadow-black/50 transition hover:scale-110 sm:bottom-6 sm:right-6">
        <ChatIcon className="size-6" />
        <span className="absolute right-0.5 top-0.5 size-3 animate-pulse rounded-full border-2 border-ink bg-emerald-400" />
      </button>
    );
  }

  return (
    <div role="dialog" aria-label="Reel Buddy chat"
      className="sheet fixed inset-x-3 bottom-3 top-20 z-[45] flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-ink shadow-2xl shadow-black/60 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:top-auto sm:h-[34rem] sm:w-[24rem]">
      <div className="flex items-center gap-3 border-b border-white/10 bg-white/[0.04] px-4 py-3">
        <Logo className="size-9 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="bg-gradient-to-r from-marigold to-mint bg-clip-text font-display text-lg font-extrabold leading-tight text-transparent">Reel Buddy</p>
          <p className="truncate text-xs text-white/50">Picks and answers for your next watch</p>
        </div>
        <button onClick={() => setMsgs(hello())} aria-label="Clear chat" title="Clear chat" className="grid size-9 place-items-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"><TrashIcon className="size-4" /></button>
        <button onClick={() => setOpen(false)} aria-label="Close chat" className="grid size-9 place-items-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"><XIcon className="size-4" /></button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {msgs.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className="max-w-[88%]">
              <div className={`whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === "user" ? "rounded-br-md bg-marigold text-ink" : "rounded-bl-md border border-white/10 bg-white/[0.07] text-white/85"}`}>
                <Rich text={m.text} />
              </div>
              {m.picks && m.picks.length > 0 && (
                <div className="mt-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {m.picks.map((r) => (
                    <button key={`${r.mediaType}-${r.tmdbId}`} onClick={() => onOpen(r)} className="group w-20 shrink-0 text-left" title={r.title}>
                      <span className="block aspect-[2/3] overflow-hidden rounded-xl bg-plum ring-1 ring-white/10">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {r.poster && <img src={r.poster} alt="" className="h-full w-full object-cover" />}
                      </span>
                      <span className="mt-1 block truncate text-xs text-white/70 transition-colors group-hover:text-marigold">{r.title}</span>
                    </button>
                  ))}
                </div>
              )}
              <p className={`mt-1 text-[11px] text-white/35 ${m.role === "user" ? "text-right" : ""}`}>{time(m.time)}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="flex gap-1 rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.07] px-4 py-3">
              {[0, 1, 2].map((k) => <span key={k} className="size-2 animate-bounce rounded-full bg-mint" style={{ animationDelay: `${k * 0.15}s` }} />)}
            </div>
          </div>
        )}
        <div ref={end} />
      </div>

      {msgs.length === 1 && (
        <div className="flex flex-wrap gap-2 px-4 pb-3">
          {CHIPS.map((c) => <button key={c} onClick={() => send(c)} className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/75 transition hover:bg-white/10">{c}</button>)}
        </div>
      )}

      <div className="flex items-end gap-2 border-t border-white/10 p-3">
        <textarea ref={box} rows={1} value={input} maxLength={500} placeholder="Ask about a movie, show or anime"
          onChange={(e) => setInput(e.target.value)} aria-label="Message"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
          className="inp max-h-28 min-h-11 flex-1 resize-none" />
        <button onClick={() => send(input)} disabled={!input.trim() || loading} aria-label="Send message"
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-marigold text-ink transition hover:brightness-110 disabled:opacity-40"><SendIcon className="size-5" /></button>
      </div>
    </div>
  );
}
