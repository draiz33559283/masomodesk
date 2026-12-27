"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface SuspenseItem {
  id: string;
  channel: string;
  externalReceipt: string | null;
  amountKes: string;
  createdAt: string;
}

export default function SuspenseAllocator({
  tenantCode,
  suspensePayments,
}: {
  tenantCode: string;
  suspensePayments: SuspenseItem[];
}) {
  const router = useRouter();
  const [admInputs, setAdmInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>("");

  if (suspensePayments.length === 0) return null;

  async function allocate(paymentId: string) {
    const admissionNo = (admInputs[paymentId] ?? "").trim();
    if (!admissionNo) return;

    setBusyId(paymentId);
    setFeedback("");
    try {
      const res = await fetch("/api/payments/suspense/allocate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId, tenantCode, admissionNo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Allocation failed");
      setFeedback(`Allocated receipt to Admission #${data.admissionNo}`);
      router.refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Error allocating funds");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="bg-amber-950/20 border border-amber-800/60 rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-300">
            Unallocated Suspense Queue ({suspensePayments.length})
          </h2>
          <p className="text-xs text-slate-400">
            Match incoming M-Pesa C2B or Bank deposits with invalid student references to a student account.
          </p>
        </div>
      </div>

      {feedback && (
        <p className="mb-3 text-xs text-emerald-300 bg-emerald-950/70 border border-emerald-800 rounded-lg px-3 py-2">
          {feedback}
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-2">Channel</th>
              <th className="py-2">Receipt Ref</th>
              <th className="py-2 text-right">Amount (KES)</th>
              <th className="py-2 pl-4">Assign Admission No.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {suspensePayments.map((p) => (
              <tr key={p.id}>
                <td className="py-2.5 text-xs">{p.channel}</td>
                <td className="py-2.5 font-mono text-xs">{p.externalReceipt ?? p.id}</td>
                <td className="py-2.5 text-right font-mono font-semibold text-amber-300">
                  {Number(p.amountKes).toFixed(2)}
                </td>
                <td className="py-2.5 pl-4">
                  <div className="flex items-center gap-2">
                    <input
                      placeholder="e.g. 1001"
                      value={admInputs[p.id] ?? ""}
                      onChange={(e) =>
                        setAdmInputs((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      className="w-28 rounded bg-slate-950 border border-slate-700 px-2.5 py-1 text-xs font-mono"
                    />
                    <button
                      onClick={() => allocate(p.id)}
                      disabled={busyId === p.id}
                      className="px-3 py-1 rounded bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {busyId === p.id ? "Posting..." : "Allocate"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
