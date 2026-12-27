"use client";

import { useState } from "react";

interface StudentSummary {
  admissionNo: string;
  fullName: string;
  grade: string;
  billed: string;
  paid: string;
  balance: string;
}

export default function StudentFeeLookup({
  onSelectStudent,
}: {
  onSelectStudent?: (tenantCode: string, admissionNo: string, suggestedAmount: string) => void;
}) {
  const [tenantCode, setTenantCode] = useState("KHS");
  const [admissionNo, setAdmissionNo] = useState("1001");
  const [student, setStudent] = useState<StudentSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setStudent(null);

    try {
      const res = await fetch(`/api/ledger/summary?tenant=${encodeURIComponent(tenantCode)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "School not found");

      const match = (data.studentBalances as StudentSummary[]).find(
        (s) => s.admissionNo.toUpperCase() === admissionNo.trim().toUpperCase()
      );
      if (!match) {
        throw new Error(`No student with Admission No. ${admissionNo} in ${tenantCode}`);
      }
      setStudent(match);
      onSelectStudent?.(tenantCode, match.admissionNo, Number(match.balance) > 0 ? match.balance : "1000");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
        Step 1 • Verify Fee Statement
      </span>
      <h2 className="text-lg font-bold mt-1 mb-4">Check Student Fee Balance</h2>

      <form onSubmit={handleLookup} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs text-slate-400 mb-1">School Code</label>
          <input
            value={tenantCode}
            onChange={(e) => setTenantCode(e.target.value.toUpperCase())}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm font-mono"
            required
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Admission No.</label>
          <input
            value={admissionNo}
            onChange={(e) => setAdmissionNo(e.target.value)}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm font-mono"
            required
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 font-semibold text-sm text-white transition"
          >
            {loading ? "Checking..." : "Check Balance"}
          </button>
        </div>
      </form>

      {error && (
        <p className="mt-4 text-xs text-rose-400 bg-rose-950/60 border border-rose-800 rounded-lg p-3">
          {error}
        </p>
      )}

      {student && (
        <div className="mt-4 rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-100">{student.fullName}</p>
              <p className="text-xs text-slate-400">
                Adm #{student.admissionNo} • {student.grade}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-950 text-emerald-300 border border-emerald-800">
              Active Student
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-xs">
            <div>
              <span className="text-slate-400 block">Total Billed</span>
              <span className="font-mono font-semibold text-slate-200">KES {student.billed}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Total Paid</span>
              <span className="font-mono font-semibold text-emerald-400">KES {student.paid}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Balance Due</span>
              <span className="font-mono font-bold text-amber-300">KES {student.balance}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
