"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface ApprovalItem {
  id: string;
  actionType: string;
  targetId: string;
  reason: string;
  status: string;
  maker: { fullName: string; role: string };
}

interface AuditItem {
  id: string;
  entity: string;
  action: string;
  createdAt: string;
  actor: { fullName: string } | null;
}

export default function GovernancePanel({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const router = useRouter();
  const [approvals, setApprovals] = useState<ApprovalItem[]>([]);
  const [logs, setLogs] = useState<AuditItem[]>([]);
  const [actionType, setActionType] = useState<"FEE_WAIVER" | "PAYMENT_REVERSAL" | "MARK_OVERRIDE">("FEE_WAIVER");
  const [targetId, setTargetId] = useState("");
  const [amountKes, setAmountKes] = useState("");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");

  const [schoolName, setSchoolName] = useState("");
  const [schoolCode, setSchoolCode] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  async function loadGovernance() {
    const res = await fetch("/api/approvals");
    if (res.ok) {
      const data = await res.json();
      setApprovals(data.approvals || []);
      setLogs(data.logs || []);
    }
  }

  useEffect(() => {
    loadGovernance();
  }, []);

  return (
    <div className="space-y-6">
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-indigo-400">
          Maker-Checker Dual Approval Queue (Waivers, Reversals &amp; Overrides)
        </h2>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setMsg("");
            const res = await fetch("/api/approvals", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                actionType,
                targetId,
                reason,
                amountKes: amountKes ? Number(amountKes) : undefined,
              }),
            });
            const data = await res.json();
            if (!res.ok) {
              setMsg(data.error || "Failed to submit approval");
              return;
            }
            setTargetId("");
            setAmountKes("");
            setReason("");
            setMsg("Submitted to Checker queue.");
            loadGovernance();
          }}
          className="grid grid-cols-1 sm:grid-cols-5 gap-2.5"
        >
          <select
            value={actionType}
            onChange={(e) => setActionType(e.target.value as "FEE_WAIVER" | "PAYMENT_REVERSAL" | "MARK_OVERRIDE")}
            className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
          >
            <option value="FEE_WAIVER">Fee Waiver / Scholarship</option>
            <option value="PAYMENT_REVERSAL">Payment Reversal</option>
            <option value="MARK_OVERRIDE">Exam Mark Override</option>
          </select>
          <input
            placeholder="Target (Adm # / Receipt)"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono"
            required
          />
          <input
            type="number"
            placeholder="Amount KES (if waiver)"
            value={amountKes}
            onChange={(e) => setAmountKes(e.target.value)}
            className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono"
          />
          <input
            placeholder="Audit Justification"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
            required
          />
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white py-2"
          >
            Submit Request
          </button>
        </form>
        {msg && <p className="text-xs text-amber-300">{msg}</p>}
        <div className="divide-y divide-slate-800 text-xs">
          {approvals.map((a) => (
            <div key={a.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono font-bold text-cyan-300 mr-2">{a.actionType}</span>
                <span>
                  Target: <strong>{a.targetId}</strong> — {a.reason} (by {a.maker.fullName})
                </span>
              </div>
              {a.status === "PENDING" ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch("/api/approvals", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ approvalId: a.id, decision: "APPROVED" }),
                      });
                      const data = await res.json();
                      if (!res.ok) setMsg(data.error || "Approval blocked");
                      loadGovernance();
                      router.refresh();
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 font-bold text-white"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/approvals", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ approvalId: a.id, decision: "REJECTED" }),
                      });
                      loadGovernance();
                    }}
                    className="px-2.5 py-1 rounded bg-rose-700 hover:bg-rose-600 font-bold text-white"
                  >
                    Reject
                  </button>
                </div>
              ) : (
                <span className="font-mono font-semibold text-slate-400">{a.status}</span>
              )}
            </div>
          ))}
        </div>
      </section>

      {isSuperAdmin && (
        <section className="bg-slate-900 border border-emerald-800/50 rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400">
            Osongo Tech Super Admin — Onboard New School Tenant
          </h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch("/api/admin/tenants", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  schoolName,
                  schoolCode,
                  adminName,
                  adminEmail,
                  adminPassword,
                }),
              });
              const data = await res.json();
              if (!res.ok) {
                setMsg(data.error || "School creation failed");
                return;
              }
              setSchoolName("");
              setSchoolCode("");
              setAdminName("");
              setAdminEmail("");
              setAdminPassword("");
              setMsg(`Provisioned school ${data.tenant.name} (${data.tenant.code}) with Chart of Accounts!`);
            }}
            className="grid grid-cols-1 sm:grid-cols-6 gap-2.5"
          >
            <input
              placeholder="School Name"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
              required
            />
            <input
              placeholder="Code (e.g. KHS2)"
              value={schoolCode}
              onChange={(e) => setSchoolCode(e.target.value.toUpperCase())}
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono"
              required
            />
            <input
              placeholder="Principal/Admin Name"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
              required
            />
            <input
              type="email"
              placeholder="Admin Email"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
              required
            />
            <input
              type="password"
              placeholder="Initial Password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
              required
            />
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white py-2"
            >
              + Provision School
            </button>
          </form>
        </section>
      )}

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">
          Immutable Security &amp; Financial Audit Trail
        </h2>
        <div className="divide-y divide-slate-800 text-xs">
          {logs.map((l) => (
            <div key={l.id} className="py-2 flex justify-between">
              <span>
                <strong className="font-mono text-indigo-300">{l.action}</strong> on {l.entity} (
                {l.actor?.fullName ?? "System"})
              </span>
              <span className="font-mono text-slate-500">
                {new Date(l.createdAt).toLocaleString("en-KE")}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
