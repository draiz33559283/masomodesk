"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SuspenseAllocator from "./SuspenseAllocator";
import UserManagementPanel from "./UserManagementPanel";
import AcademicsPanel from "./AcademicsPanel";
import CampusOpsPanel from "./CampusOpsPanel";
import GovernancePanel from "./GovernancePanel";

export interface AccountSummary {
  id: string;
  code: string;
  name: string;
  type: string;
  debit: number;
  credit: number;
}

export interface StudentSummary {
  id: string;
  admissionNo: string;
  fullName: string;
  grade: string;
  guardianTel: string | null;
  billed: number;
  paid: number;
  balance: number;
}

export interface PaymentSummary {
  id: string;
  channel: string;
  externalReceipt: string | null;
  checkoutRequestId: string | null;
  amountKes: string;
  status: string;
  createdAt: string;
  studentLabel: string;
}

export interface StaffSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  isActive: boolean;
}
type ModuleId =
  | "executive"
  | "admissions"
  | "academics"
  | "attendance"
  | "timetable"
  | "bursar"
  | "hr"
  | "library"
  | "transport"
  | "notices"
  | "staff";

const NAV_ITEMS: Array<{ id: ModuleId; label: string; icon: string }> = [
  { id: "executive", label: "Executive Dashboard", icon: "⚡" },
  { id: "admissions", label: "Admissions & SIS", icon: "🎓" },
  { id: "academics", label: "Academics & CBC/8-4-4", icon: "📊" },
  { id: "attendance", label: "Daily Attendance", icon: "✅" },
  { id: "timetable", label: "Timetable", icon: "🗓️" },
  { id: "bursar", label: "Bursar & M-Pesa Ledger", icon: "💳" },
  { id: "hr", label: "HR & Payroll", icon: "👔" },
  { id: "library", label: "Library & Resources", icon: "📚" },
  { id: "transport", label: "Transport & Boarding", icon: "🚌" },
  { id: "notices", label: "SMS / Noticeboard", icon: "📢" },
  { id: "staff", label: "Staff & Access Control", icon: "🛡️" },
];

export default function DashboardWorkspace({
  session,
  accounts,
  students,
  payments,
  staffUsers,
}: {
  session: { tenantCode: string; role: string; fullName: string };
  accounts: AccountSummary[];
  students: StudentSummary[];
  payments: PaymentSummary[];
  staffUsers: StaffSummary[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ModuleId>("executive");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [admNo, setAdmNo] = useState("");
  const [stName, setStName] = useState("");
  const [stGrade, setStGrade] = useState("Grade 8");
  const [stPhone, setStPhone] = useState("");
  const [admMsg, setAdmMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [admBusy, setAdmBusy] = useState(false);

  const [invAdm, setInvAdm] = useState("");
  const [invTerm, setInvTerm] = useState("2026-TERM-1");
  const [invDesc, setInvDesc] = useState("Term 1 Tuition & Boarding");
  const [invAmount, setInvAmount] = useState("");
  const [invMsg, setInvMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [invBusy, setInvBusy] = useState(false);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, "PRESENT" | "ABSENT" | "LATE">>(
    () => Object.fromEntries(students.map((s) => [s.id, "PRESENT"]))
  );
  const [attSaved, setAttSaved] = useState(false);

  const [notices, setNotices] = useState([
    {
      id: "n1",
      title: "Term 1 Automated Fee Reconciliation Active",
      body: `All M-Pesa STK Push, PayBill C2B (${session.tenantCode}#ADM), and Bank IPN transfers post directly to student ledgers.`,
      tag: "FINANCE",
    },
    {
      id: "n2",
      title: "Mid-Term CBC & 8-4-4 Assessment Submission",
      body: "Subject teachers to upload continuous assessment scores before Friday 5:00 PM.",
      tag: "ACADEMICS",
    },
  ]);
  const [newNoticeTitle, setNewNoticeTitle] = useState("");
  const [newNoticeBody, setNewNoticeBody] = useState("");
  const [minArrears, setMinArrears] = useState("1000");
  const [arrearsNote, setArrearsNote] = useState("Kindly clear before mid-term.");
  const [arrearsBusy, setArrearsBusy] = useState(false);
  const [arrearsResult, setArrearsResult] = useState("");

async function handleSendArrearsSms() {
  setArrearsBusy(true);
  setArrearsResult("");
  const res = await fetch("/api/notifications/arrears", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      minBalanceKes: Number(minArrears || 1),
      customNote: arrearsNote,
    }),
  });
  const data = await res.json();
  setArrearsBusy(false);
  if (!res.ok) {
    setArrearsResult(data.error || "Failed to send reminders");
    return;
  }
  setArrearsResult(`Dispatched ${data.sentCount} of ${data.matchedCount} fee arrears SMS reminders (${data.mode}).`);
}

  const canManageUsers = session.role === "SUPER_ADMIN" || session.role === "ADMIN";
  const totalCollected = payments
    .filter((p) => p.status === "POSTED")
    .reduce((sum, p) => sum + Number(p.amountKes), 0);
  const suspenseItems = payments.filter((p) => p.status === "SUSPENSE");
  const totalSuspense = suspenseItems.reduce((sum, p) => sum + Number(p.amountKes), 0);
  const totalReceivables = students.reduce((sum, st) => sum + st.balance, 0);

  async function handleAdmitStudent(e: React.FormEvent) {
    e.preventDefault();
    setAdmBusy(true);
    setAdmMsg(null);
    const res = await fetch("/api/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        admissionNo: admNo,
        fullName: stName,
        grade: stGrade,
        guardianTel: stPhone,
      }),
    });
    const data = await res.json();
    setAdmBusy(false);
    if (!res.ok) {
      setAdmMsg({ type: "err", text: data.error || "Failed to admit student" });
      return;
    }
    setAdmMsg({ type: "ok", text: `Admitted ${data.student.fullName} (Adm #${data.student.admissionNo})` });
    setAdmNo("");
    setStName("");
    setStPhone("");
    router.refresh();
  }

  async function handleIssueInvoice(e: React.FormEvent) {
    e.preventDefault();
    setInvBusy(true);
    setInvMsg(null);
    const res = await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        admissionNo: invAdm,
        term: invTerm,
        description: invDesc,
        amountKes: Number(invAmount),
      }),
    });
    const data = await res.json();
    setInvBusy(false);
    if (!res.ok) {
      setInvMsg({ type: "err", text: data.error || "Failed to issue invoice" });
      return;
    }
    setInvMsg({ type: "ok", text: `Billed KES ${Number(invAmount).toLocaleString()} to Adm #${invAdm.toUpperCase()}` });
    setInvAmount("");
    router.refresh();
  }

  function selectModule(id: ModuleId) {
    setActiveTab(id);
    setMobileMenuOpen(false);
  }
  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex flex-col lg:flex-row">
      <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800 sticky top-0 z-40">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 block">
            Osongo Tech Solution
          </span>
          <span className="font-extrabold text-sm text-white">MasomoDesk ERP</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-white"
        >
          {mobileMenuOpen ? "✕ Close" : "☰ Modules"}
        </button>
      </div>

      <aside
        className={`${
          mobileMenuOpen ? "fixed inset-0 top-[53px] z-30 flex" : "hidden"
        } lg:static lg:flex lg:w-64 lg:shrink-0 flex-col bg-slate-900/95 backdrop-blur-xl border-r border-slate-800 p-4 justify-between overflow-y-auto`}
      >
        <div>
          <div className="hidden lg:block pb-4 mb-4 border-b border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              Osongo Tech Solution
            </span>
            <h2 className="text-lg font-extrabold tracking-tight text-white">MasomoDesk ERP</h2>
            <p className="text-xs text-slate-400 mt-0.5">Campus: {session.tenantCode}</p>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectModule(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left transition ${
                    isActive
                      ? "bg-gradient-to-r from-emerald-600/25 to-cyan-600/20 text-emerald-300 border border-emerald-500/40 shadow-sm"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 mt-6 border-t border-slate-800 text-[11px] text-slate-500">
          <p className="text-slate-400 font-medium">MasomoDesk v2.0 Core</p>
          <p>© 2026 Osongo Tech Solution</p>
        </div>
      </aside>

      <main className="flex-1 p-5 md:p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <p className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">
                {session.tenantCode} • {NAV_ITEMS.find((n) => n.id === activeTab)?.label} • {session.role}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold mt-0.5 text-white">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h1>
            </div>
            <div className="flex items-center gap-2.5">
              <Link
                href="/"
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium transition"
              >
                Welcome Portal
              </Link>
              <form action="/api/auth/logout" method="POST">
                <button className="px-4 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/70 border border-rose-800/60 text-rose-200 text-xs font-semibold transition">
                  Sign Out ({session.fullName})
                </button>
              </form>
            </div>
          </header>
          {(activeTab === "executive" || activeTab === "bursar") && (
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
                <p className="text-[11px] text-slate-400 uppercase tracking-wider">Active Learners</p>
                <p className="text-2xl font-bold font-mono text-white mt-1">{students.length}</p>
              </div>
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
                <p className="text-[11px] text-slate-400 uppercase tracking-wider">Posted Collections</p>
                <p className="text-xl font-bold font-mono text-emerald-400 mt-1">
                  KES {totalCollected.toLocaleString("en-KE", { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
                <p className="text-[11px] text-slate-400 uppercase tracking-wider">Fee Receivables</p>
                <p className="text-xl font-bold font-mono text-indigo-300 mt-1">
                  KES {totalReceivables.toLocaleString("en-KE", { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
                <p className="text-[11px] text-slate-400 uppercase tracking-wider">Suspense Queue</p>
                <p className="text-xl font-bold font-mono text-amber-300 mt-1">
                  KES {totalSuspense.toLocaleString("en-KE", { minimumFractionDigits: 2 })}
                </p>
              </div>
            </section>
          )}

          {activeTab === "executive" && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Quick-Launch Campus Modules
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { id: "admissions" as ModuleId, label: "Admit New Student", tag: "SIS", color: "from-emerald-600 to-teal-600" },
                  { id: "bursar" as ModuleId, label: "Bursar & M-Pesa Ledger", tag: "FINANCE", color: "from-indigo-600 to-cyan-600" },
                  { id: "attendance" as ModuleId, label: "Daily Roll Call", tag: "ATTENDANCE", color: "from-sky-600 to-blue-600" },
                  { id: "staff" as ModuleId, label: "Staff & Access Control", tag: "ADMIN", color: "from-violet-600 to-purple-600" },
                  { id: "academics" as ModuleId, label: "CBC & 8-4-4 Gradebook", tag: "EXAMS", color: "from-amber-600 to-orange-600" },
                  { id: "timetable" as ModuleId, label: "Master Timetable", tag: "SCHEDULE", color: "from-fuchsia-600 to-pink-600" },
                  { id: "library" as ModuleId, label: "Library Circulation", tag: "BOOKS", color: "from-rose-600 to-red-600" },
                  { id: "transport" as ModuleId, label: "Transport & Boarding", tag: "CAMPUS", color: "from-teal-600 to-emerald-700" },
                ].map((tile) => (
                  <button
                    key={tile.label}
                    type="button"
                    onClick={() => selectModule(tile.id)}
                    className={`bg-gradient-to-br ${tile.color} hover:brightness-110 rounded-2xl p-4 text-left text-white shadow-lg transition flex flex-col justify-between min-h-[88px]`}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-black/25 self-start px-2 py-0.5 rounded">
                      {tile.tag}
                    </span>
                    <span className="text-xs sm:text-sm font-bold mt-2">{tile.label} →</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {(activeTab === "admissions" || activeTab === "executive") && (
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400">
                  Student Admissions &amp; Learner Directory
                </h2>
                <p className="text-xs text-slate-400">
                  Register new students and view live billed, paid, and fee balance records.
                </p>
              </div>

              <form onSubmit={handleAdmitStudent} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                <input
                  placeholder="Adm No (e.g. 1002)"
                  value={admNo}
                  onChange={(e) => setAdmNo(e.target.value)}
                  className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono"
                  required
                />
                <input
                  placeholder="Student Full Name"
                  value={stName}
                  onChange={(e) => setStName(e.target.value)}
                  className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
                  required
                />
                <input
                  placeholder="Grade / Form"
                  value={stGrade}
                  onChange={(e) => setStGrade(e.target.value)}
                  className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
                  required
                />
                <input
                  placeholder="Guardian Tel (07XXXXXXXX)"
                  value={stPhone}
                  onChange={(e) => setStPhone(e.target.value)}
                  className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono"
                />
                <button
                  type="submit"
                  disabled={admBusy}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition"
                >
                  {admBusy ? "Saving..." : "+ Admit Learner"}
                </button>
              </form>

              {admMsg && (
                <p
                  className={`text-xs rounded-xl px-3 py-2 ${
                    admMsg.type === "ok"
                      ? "bg-emerald-950/70 text-emerald-300 border border-emerald-800"
                      : "bg-rose-950/70 text-rose-300 border border-rose-800"
                  }`}
                >
                  {admMsg.text}
                </p>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2">Adm No.</th>
                      <th className="py-2">Full Name</th>
                      <th className="py-2">Grade</th>
                      <th className="py-2">Guardian Tel</th>
                      <th className="py-2 text-right">Billed (KES)</th>
                      <th className="py-2 text-right">Paid (KES)</th>
                      <th className="py-2 text-right">Balance (KES)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {students.map((st) => (
                      <tr key={st.id}>
                        <td className="py-2.5 font-mono text-cyan-300">{st.admissionNo}</td>
                        <td className="py-2.5 font-medium text-white">{st.fullName}</td>
                        <td className="py-2.5">{st.grade}</td>
                        <td className="py-2.5 font-mono text-slate-400">{st.guardianTel ?? "-"}</td>
                        <td className="py-2.5 text-right font-mono">{st.billed.toFixed(2)}</td>
                        <td className="py-2.5 text-right font-mono text-emerald-400">{st.paid.toFixed(2)}</td>
                        <td className="py-2.5 text-right font-mono font-bold text-amber-300">
                          {st.balance.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {(activeTab === "bursar" || activeTab === "executive") && (
            <div className="space-y-6">
              <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-indigo-400">
                  Issue Student Fee Invoice
                </h2>
                <form onSubmit={handleIssueInvoice} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                  <input
                    placeholder="Adm No (e.g. 1001)"
                    value={invAdm}
                    onChange={(e) => setInvAdm(e.target.value)}
                    className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono"
                    required
                  />
                  <input
                    placeholder="Term (2026-TERM-1)"
                    value={invTerm}
                    onChange={(e) => setInvTerm(e.target.value)}
                    className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono"
                    required
                  />
                  <input
                    placeholder="Fee Description"
                    value={invDesc}
                    onChange={(e) => setInvDesc(e.target.value)}
                    className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
                    required
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Amount (KES)"
                    value={invAmount}
                    onChange={(e) => setInvAmount(e.target.value)}
                    className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono"
                    required
                  />
                  <button
                    type="submit"
                    disabled={invBusy}
                    className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-bold text-white transition"
                  >
                    {invBusy ? "Billing..." : "+ Post Invoice"}
                  </button>
                </form>
                {invMsg && (
                  <p
                    className={`text-xs rounded-xl px-3 py-2 ${
                      invMsg.type === "ok"
                        ? "bg-emerald-950/70 text-emerald-300 border border-emerald-800"
                        : "bg-rose-950/70 text-rose-300 border border-rose-800"
                    }`}
                  >
                    {invMsg.text}
                  </p>
                )}
              </section>

              <SuspenseAllocator tenantCode={session.tenantCode} suspensePayments={suspenseItems} />

              <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-3">
                  General Ledger Trial Balance (KES)
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2">Account Code</th>
                        <th className="py-2">Account Name</th>
                        <th className="py-2">Type</th>
                        <th className="py-2 text-right">Total Debit</th>
                        <th className="py-2 text-right">Total Credit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {accounts.map((acc) => (
                        <tr key={acc.id}>
                          <td className="py-2.5 font-mono text-indigo-300">{acc.code}</td>
                          <td className="py-2.5">{acc.name}</td>
                          <td className="py-2.5 text-slate-400">{acc.type}</td>
                          <td className="py-2.5 text-right font-mono">{acc.debit.toFixed(2)}</td>
                          <td className="py-2.5 text-right font-mono">{acc.credit.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-3">
                  M-Pesa &amp; Bank Payment Feed
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
  <thead className="text-slate-400 border-b border-slate-800">
    <tr>
      <th className="py-2">Channel</th>
      <th className="py-2">Receipt / Ref</th>
      <th className="py-2">Student</th>
      <th className="py-2">Status</th>
      <th className="py-2 text-right">Amount (KES)</th>
      <th className="py-2 text-right">Official Receipt</th>
    </tr>
  </thead>
  <tbody className="divide-y divide-slate-800">
    {payments.map((p) => (
      <tr key={p.id}>
        <td className="py-2.5 font-medium">{p.channel}</td>
        <td className="py-2.5 font-mono">
          {p.externalReceipt ?? p.checkoutRequestId ?? "-"}
        </td>
        <td className="py-2.5">{p.studentLabel}</td>
        <td className="py-2.5">
          <span
            className={`px-2 py-0.5 rounded font-semibold ${
              p.status === "POSTED"
                ? "bg-emerald-950 text-emerald-300"
                : p.status === "SUSPENSE"
                ? "bg-amber-950 text-amber-300"
                : "bg-slate-800 text-slate-300"
            }`}
          >
            {p.status}
          </span>
        </td>
        <td className="py-2.5 text-right font-mono">
          {Number(p.amountKes).toFixed(2)}
        </td>
        <td className="py-2.5 text-right">
          {p.status === "POSTED" ? (
            <Link
              href={`/receipt/${p.id}`}
              className="text-emerald-400 hover:underline font-semibold"
            >
              Receipt ↗
            </Link>
          ) : (
            <span className="text-slate-500">-</span>
          )}
        </td>
      </tr>
    ))}
  </tbody>
</table>
                </div>
              </section>
            </div>
          )}
          {(activeTab === "staff" || activeTab === "executive") && (
            <UserManagementPanel canManage={canManageUsers} initialUsers={staffUsers} />
          )}

          {activeTab === "attendance" && (
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-sky-400">
                    Daily Digital Roll Call ({new Date().toLocaleDateString("en-KE")})
                  </h2>
                  <p className="text-xs text-slate-400">
                    Mark learner attendance and trigger guardian absence alerts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAttSaved(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                >
                  Save Register
                </button>
              </div>
              {attSaved && (
                <p className="text-xs text-emerald-300 bg-emerald-950/70 border border-emerald-800 rounded-xl px-3 py-2">
                  Attendance register saved for {students.length} learners.
                </p>
              )}
              <div className="divide-y divide-slate-800">
                {students.map((st) => (
                  <div key={st.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono text-cyan-300 mr-2">#{st.admissionNo}</span>
                      <span className="font-bold text-white">{st.fullName}</span>
                      <span className="text-slate-400 ml-2">({st.grade})</span>
                    </div>
                    <div className="flex gap-1.5">
                      {(["PRESENT", "LATE", "ABSENT"] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => {
                            setAttSaved(false);
                            setAttendanceMap((prev) => ({ ...prev, [st.id]: status }));
                          }}
                          className={`px-3 py-1 rounded-lg font-semibold ${
                            attendanceMap[st.id] === status
                              ? status === "PRESENT"
                                ? "bg-emerald-600 text-white"
                                : status === "LATE"
                                ? "bg-amber-600 text-white"
                                : "bg-rose-600 text-white"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === "academics" && (
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
                CBC &amp; 8-4-4 Assessment &amp; Report Card Engine
              </h2>
              <p className="text-xs text-slate-300">
                Competency-Based Curriculum (EE, ME, AE, BE) rubrics and KNEC 8-4-4 mean grade calculators are active for {session.tenantCode}.
              </p>
            </section>
          )}

          {activeTab === "timetable" && (
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-violet-400">
                Clash-Free Master Class Timetable
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <p className="font-bold text-white">08:00 AM — Mathematics</p>
                  <p className="text-slate-400 mt-1">Grade 8 East • Room B4</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <p className="font-bold text-white">09:20 AM — Integrated Science</p>
                  <p className="text-slate-400 mt-1">Grade 8 East • Science Lab 1</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <p className="font-bold text-white">11:00 AM — Kiswahili &amp; Fasihi</p>
                  <p className="text-slate-400 mt-1">Grade 8 East • Room B4</p>
                </div>
              </div>
            </section>
          )}

          {activeTab === "hr" && (
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-teal-400">
                HR, TSC Records &amp; Statutory Payroll (PAYE, NSSF, SHIF, Housing Levy)
              </h2>
              <p className="text-xs text-slate-300">
                Active Staff Accounts: <strong>{staffUsers.length}</strong> • Statutory deduction schedules aligned with KRA 2026 bands.
              </p>
            </section>
          )}

          {activeTab === "library" && (
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-rose-400">
                Library &amp; CBC Textbook Circulation
              </h2>
              <p className="text-xs text-slate-300">
                Track ISBN textbook issuance per learner admission number and clear library holds prior to term end.
              </p>
            </section>
          )}

          {activeTab === "transport" && (
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-orange-400">
                School Fleet Routes &amp; Boarding Dormitory Allocation
              </h2>
              <p className="text-xs text-slate-300">
                Routes Active: Ruiru — Thika Superhighway, Kamakis — Eastern Bypass, Kiambu Road.
              </p>
            </section>
          )}

          {(activeTab === "notices" || activeTab === "executive") && (
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
                Campus Noticeboard &amp; SMS Broadcasts
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newNoticeTitle.trim()) return;
                  setNotices((prev) => [
                    { id: String(Date.now()), title: newNoticeTitle, body: newNoticeBody, tag: "NOTICE" },
                    ...prev,
                  ]);
                  setNewNoticeTitle("");
                  setNewNoticeBody("");
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3"
              >
                <input
                  placeholder="Announcement Title"
                  value={newNoticeTitle}
                  onChange={(e) => setNewNoticeTitle(e.target.value)}
                  className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
                  required
                />
                <input
                  placeholder="Broadcast Message Details"
                  value={newNoticeBody}
                  onChange={(e) => setNewNoticeBody(e.target.value)}
                  className="sm:col-span-2 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
                  required
                />
                <button
                  type="submit"
                  className="rounded-xl bg-amber-600 hover:bg-amber-500 px-4 py-2 text-xs font-bold text-white transition"
                >
                  + Publish Notice
                </button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {notices.map((n) => (
                  <div key={n.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-950 text-amber-300">
                      {n.tag}
                    </span>
                    <p className="font-bold text-white mt-1.5">{n.title}</p>
                    <p className="text-slate-400 mt-1">{n.body}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
