"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "./Cards";

export default function Login() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const res = await fetch("/api/auth", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pw }),
    });
    if (res.ok) router.refresh();
    else { setErr("That password doesn't match. Try again."); setBusy(false); }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl border border-white/10 bg-white/[0.04] p-7 backdrop-blur">
        <Logo className="size-12" />
        <h1 className="mt-4 bg-gradient-to-r from-marigold to-mint bg-clip-text font-display text-4xl font-extrabold leading-none tracking-tight text-transparent">SharedScreens</h1>
        <p className="mt-3 text-sm text-white/60">Private to the two of us. Enter your password to open the ledger.</p>
        <input type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)}
          placeholder="Password" aria-label="Password" className="inp mt-6" />
        {err && <p role="alert" className="mt-3 text-sm text-rose-300">{err}</p>}
        <button disabled={busy || !pw} className="mt-5 w-full rounded-xl bg-marigold py-3 font-semibold text-ink transition hover:brightness-110 disabled:opacity-50">
          {busy ? "Checking…" : "Open ledger"}
        </button>
      </form>
    </main>
  );
}
