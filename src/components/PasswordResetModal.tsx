"use client";

import { useState } from "react";

export default function PasswordResetModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<"request" | "confirm">("request");
  const [identifier, setIdentifier] = useState("draizosongo@gmail.com");
  const [channel, setChannel] = useState<"EMAIL" | "SMS">("SMS");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/auth/reset-password/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, channel }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMsg({ type: "err", text: data.error || "Failed to send OTP" });
      return;
    }
    setMsg({ type: "ok", text: data.message });
    setStep("confirm");
  }

  async function confirmReset(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/auth/reset-password/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, code, newPassword }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMsg({ type: "err", text: data.error || "Reset failed" });
      return;
    }
    setMsg({ type: "ok", text: data.message });
    setTimeout(onClose, 1500);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-neutral-900 border border-neutral-700 rounded-2xl p-6 text-neutral-100 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Reset Staff Password</h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-white text-sm">
            ✕
          </button>
        </div>

        {step === "request" ? (
          <form onSubmit={requestOtp} className="space-y-3">
            <div>
              <label className="block text-xs text-neutral-400 mb-1">
                Registered Email or Phone (0790080461)
              </label>
              <input
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full rounded-lg bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-neutral-400 mb-1">Send 6-Digit OTP Via</label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setChannel("SMS")}
                  className={`py-2 rounded-lg border font-semibold ${
                    channel === "SMS"
                      ? "bg-emerald-600 border-emerald-500 text-white"
                      : "bg-neutral-950 border-neutral-700 text-neutral-400"
                  }`}
                >
                  SMS OTP
                </button>
                <button
                  type="button"
                  onClick={() => setChannel("EMAIL")}
                  className={`py-2 rounded-lg border font-semibold ${
                    channel === "EMAIL"
                      ? "bg-indigo-600 border-indigo-500 text-white"
                      : "bg-neutral-950 border-neutral-700 text-neutral-400"
                  }`}
                >
                  Email OTP
                </button>
              </div>
            </div>

            {msg && (
              <p className={`text-xs ${msg.type === "ok" ? "text-emerald-400" : "text-rose-400"}`}>
                {msg.text}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold uppercase tracking-wider text-white"
            >
              {busy ? "Sending Code..." : "Send Reset Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={confirmReset} className="space-y-3">
            <div>
              <label className="block text-xs text-neutral-400 mb-1">6-Digit OTP Code</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                maxLength={6}
                className="w-full rounded-lg bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm font-mono tracking-widest text-center"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-neutral-400 mb-1">New Password (min 8 chars)</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg bg-neutral-950 border border-neutral-700 px-3 py-2 text-sm"
                required
              />
            </div>

            {msg && (
              <p className={`text-xs ${msg.type === "ok" ? "text-emerald-400" : "text-rose-400"}`}>
                {msg.text}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold uppercase tracking-wider text-white"
            >
              {busy ? "Updating..." : "Confirm New Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
