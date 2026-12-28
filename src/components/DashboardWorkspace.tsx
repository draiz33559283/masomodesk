"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SuspenseAllocator from "./SuspenseAllocator";
import UserManagementPanel from "./UserManagementPanel";
import AcademicsPanel from "./AcademicsPanel";
import CampusOpsPanel from "./CampusOpsPanel";
import GovernancePanel from "./GovernancePanel";
import { ModuleIcon } from "./ErpIcons";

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

const NAV_ITEMS: Array<{ id: ModuleId; label: string }> = [
  { id: "executive", label: "Executive Overview" },
  { id: "admissions", label: "Admissions & SIS" },
  { id: "academics", label: "Academics & CBC / 8-4-4" },
  { id: "attendance", label: "Daily Attendance" },
  { id: "timetable", label: "Master Timetable" },
  { id: "bursar", label: "Bursar & M-Pesa Ledger" },
  { id: "hr", label: "HR & Statutory Payroll" },
  { id: "library", label: "Library & Assets" },
  { id: "transport", label: "Transport & Boarding" },
  { id: "notices", label: "SMS & Noticeboard" },
  { id: "staff", label: "Audit & Access Control" },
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
      title: "Automated M-Pesa & Bank Reconciliation Active",
      body: `PayBill C2B (${session.tenantCode}#ADM), STK Express, and Bank IPN transfers post directly to student ledgers.`,
      tag: "TREASURY",
    },
    {
      id: "n2",
      title: "Term 1 Continuous Assessment & KEMIS Verification",
      body: "Class teachers to verify learner UPI numbers and submit mid-term rubrics.",
      tag: "ACADEMICS",
    },
  ]);
  const [newNoticeTitle, setNewNoticeTitle] = useState("");
  const [newNoticeBody, setNewNoticeBody] = useState("");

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
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row pb-16 lg:pb-0">
      <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-slate-900 text-white sticky top-0 z-40 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-emerald-600 flex items-center justify-center font-bold text-xs">
            MD
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight block leading-none">MasomoDesk</span>
            <span className="text-[10px] text-slate-400">Osongo Tech Solution</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium border border-slate-700"
        >
          {mobileMenuOpen ? "Close" : "All Modules"}
        </button>
      </div>

      <aside
        className={`${
          mobileMenuOpen ? "fixed inset-0 top-[53px] z-30 flex" : "hidden"
        } lg:static lg:flex lg:w-64 lg:shrink-0 flex-col bg-slate-900 text-slate-200 p-4 justify-between overflow-y-auto`}
      >
        <div>
          <div className="hidden lg:flex items-center gap-3 pb-4 mb-5 border-b border-slate-800">
            <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
              MD
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-white">MasomoDesk ERP</h2>
              <p className="text-[11px] text-slate-400">Osongo Tech Solution</p>
            </div>
          </div>

          <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Campus Modules • {session.tenantCode}
          </p>

          <nav className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectModule(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium text-left transition ${
                    isActive
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <ModuleIcon id={item.id} className="w-4 h-4 shrink-0 opacity-90" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 mt-6 border-t border-slate-800 text-[11px] text-slate-400">
          <p className="font-medium text-slate-300">MasomoDesk Enterprise</p>
          <p className="text-slate-500 mt-0.5">© 2026 Osongo Tech Solution</p>
        </div>
      </aside>

      <main className="flex-1 p-5 md:p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl px-5 py-4 shadow-xs">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-emerald-700">{session.tenantCode}</span>
                <span>/</span>
                <span className="font-medium text-slate-700">
                  {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px]">
                  {session.role}
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h1>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                href="/"
                className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition"
              >
                Public Portal
              </Link>
              <form action="/api/auth/logout" method="POST">
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition"
                >
                  Sign Out ({session.fullName})
                </button>
              </form>
            </div>
          </header>

          {(activeTab === "executive" || activeTab === "bursar") && (
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Enrolled Learners</p>
                <p className="text-2xl font-bold tabular-nums text-slate-900 mt-1">{students.length}</p>
                <p className="text-[11px] text-slate-400 mt-1">Active KEMIS-ready roll</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Posted Collections</p>
                <p className="text-xl font-bold tabular-nums text-emerald-700 mt-1">
                  KES {totalCollected.toLocaleString("en-KE", { minimumFractionDigits: 2 })}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">M-Pesa &amp; Bank reconciled</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Outstanding Receivables</p>
                <p className="text-xl font-bold tabular-nums text-slate-900 mt-1">
                  KES {totalReceivables.toLocaleString("en-KE", { minimumFractionDigits: 2 })}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Net term fee balance</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Unallocated Suspense</p>
                <p className="text-xl font-bold tabular-nums text-amber-700 mt-1">
                  KES {totalSuspense.toLocaleString("en-KE", { minimumFractionDigits: 2 })}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">{suspenseItems.length} item(s) pending match</p>
              </div>
            </section>
          )}
          {(activeTab === "admissions" || activeTab === "executive") && (
            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Student Admissions &amp; Fee Ledger Directory
                  </h2>
                  <p className="text-xs text-slate-500">
                    Register new learners and inspect billed, paid, and net balance figures.
                  </p>
                </div>
                <a
                  href="/api/students/kemis-export"
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200"
                >
                  Export KEMIS CSV
                </a>
              </div>

              <form onSubmit={handleAdmitStudent} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                <input
                  placeholder="Adm No (e.g. 1002)"
                  value={admNo}
                  onChange={(e) => setAdmNo(e.target.value)}
                  className="rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900"
                  required
                />
                <input
                  placeholder="Student Full Name"
                  value={stName}
                  onChange={(e) => setStName(e.target.value)}
                  className="rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  required
                />
                <input
                  placeholder="Grade / Form"
                  value={stGrade}
                  onChange={(e) => setStGrade(e.target.value)}
                  className="rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  required
                />
                <input
                  placeholder="Guardian Tel (07XXXXXXXX)"
                  value={stPhone}
                  onChange={(e) => setStPhone(e.target.value)}
                  className="rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900"
                />
                <button
                  type="submit"
                  disabled={admBusy}
                  className="rounded-lg bg-emerald-700 hover:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition"
                >
                  {admBusy ? "Saving..." : "Admit Learner"}
                </button>
              </form>

              {admMsg && (
                <p
                  className={`text-xs rounded-lg px-3 py-2 ${
                    admMsg.type === "ok"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-rose-50 text-rose-800 border border-rose-200"
                  }`}
                >
                  {admMsg.text}
                </p>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-slate-500 bg-slate-50 border-y border-slate-200">
                    <tr>
                      <th className="py-2.5 px-2">Adm No.</th>
                      <th className="py-2.5 px-2">Full Name</th>
                      <th className="py-2.5 px-2">Grade</th>
                      <th className="py-2.5 px-2">Guardian Tel</th>
                      <th className="py-2.5 px-2 text-right">Billed (KES)</th>
                      <th className="py-2.5 px-2 text-right">Paid (KES)</th>
                      <th className="py-2.5 px-2 text-right">Balance (KES)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((st) => (
                      <tr key={st.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-2 font-mono font-semibold text-slate-700">{st.admissionNo}</td>
                        <td className="py-2.5 px-2 font-medium text-slate-900">{st.fullName}</td>
                        <td className="py-2.5 px-2 text-slate-600">{st.grade}</td>
                        <td className="py-2.5 px-2 font-mono text-slate-500">{st.guardianTel ?? "-"}</td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums">{st.billed.toFixed(2)}</td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-emerald-700">
                          {st.paid.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums font-bold text-slate-900">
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
              <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                <h2 className="text-sm font-bold text-slate-900">Issue Term Fee Invoice</h2>
                <form onSubmit={handleIssueInvoice} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                  <input
                    placeholder="Adm No (e.g. 1001)"
                    value={invAdm}
                    onChange={(e) => setInvAdm(e.target.value)}
                    className="rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-xs font-mono"
                    required
                  />
                  <input
                    placeholder="Term (2026-TERM-1)"
                    value={invTerm}
                    onChange={(e) => setInvTerm(e.target.value)}
                    className="rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-xs font-mono"
                    required
                  />
                  <input
                    placeholder="Fee Vote Head / Description"
                    value={invDesc}
                    onChange={(e) => setInvDesc(e.target.value)}
                    className="rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-xs"
                    required
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Amount (KES)"
                    value={invAmount}
                    onChange={(e) => setInvAmount(e.target.value)}
                    className="rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-xs font-mono"
                    required
                  />
                  <button
                    type="submit"
                    disabled={invBusy}
                    className="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-white transition"
                  >
                    {invBusy ? "Posting..." : "Post Invoice"}
                  </button>
                </form>
                {invMsg && (
                  <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                    {invMsg.text}
                  </p>
                )}
              </section>

              <SuspenseAllocator tenantCode={session.tenantCode} suspensePayments={suspenseItems} />

              <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                <h2 className="text-sm font-bold text-slate-900 mb-3">General Ledger Trial Balance (KES)</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="text-slate-500 bg-slate-50 border-y border-slate-200">
                      <tr>
                        <th className="py-2.5 px-2">Account Code</th>
                        <th className="py-2.5 px-2">Account Name</th>
                        <th className="py-2.5 px-2">Type</th>
                        <th className="py-2.5 px-2 text-right">Total Debit</th>
                        <th className="py-2.5 px-2 text-right">Total Credit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {accounts.map((acc) => (
                        <tr key={acc.id}>
                          <td className="py-2.5 px-2 font-mono text-slate-700">{acc.code}</td>
                          <td className="py-2.5 px-2 font-medium text-slate-900">{acc.name}</td>
                          <td className="py-2.5 px-2 text-slate-500">{acc.type}</td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums">{acc.debit.toFixed(2)}</td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums">{acc.credit.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                <h2 className="text-sm font-bold text-slate-900 mb-3">M-Pesa &amp; Bank Payment Feed</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="text-slate-500 bg-slate-50 border-y border-slate-200">
                      <tr>
                        <th className="py-2.5 px-2">Channel</th>
                        <th className="py-2.5 px-2">Receipt / Ref</th>
                        <th className="py-2.5 px-2">Student</th>
                        <th className="py-2.5 px-2">Status</th>
                        <th className="py-2.5 px-2 text-right">Amount (KES)</th>
                        <th className="py-2.5 px-2 text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2.5 px-2 font-medium text-slate-800">{p.channel}</td>
                          <td className="py-2.5 px-2 font-mono text-slate-600">
                            {p.externalReceipt ?? p.checkoutRequestId ?? "-"}
                          </td>
                          <td className="py-2.5 px-2 text-slate-800">{p.studentLabel}</td>
                          <td className="py-2.5 px-2">
                            <span
                              className={`px-2 py-0.5 rounded font-semibold ${
                                p.status === "POSTED"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : p.status === "SUSPENSE"
                                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                            {Number(p.amountKes).toFixed(2)}
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            {p.status === "POSTED" ? (
                              <Link
                                href={`/receipt/${p.id}`}
                                className="text-emerald-700 hover:underline font-semibold"
                              >
                                View PDF
                              </Link>
                            ) : (
                              <span className="text-slate-400">-</span>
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
            <div className="space-y-6">
              <UserManagementPanel canManage={canManageUsers} initialUsers={staffUsers} />
              <GovernancePanel isSuperAdmin={session.role === "SUPER_ADMIN"} />
            </div>
          )}

          {activeTab === "academics" && <AcademicsPanel />}
          {activeTab === "hr" && <CampusOpsPanel section="hr" />}
          {activeTab === "library" && <CampusOpsPanel section="library" />}
          {activeTab === "transport" && <CampusOpsPanel section="transport" />}

          {activeTab === "attendance" && (
            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Daily Roll Call ({new Date().toLocaleDateString("en-KE")})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Mark learner attendance and dispatch absence SMS alerts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAttSaved(true)}
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white"
                >
                  Save Register
                </button>
              </div>
              {attSaved && (
                <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                  Attendance register saved for {students.length} learners.
                </p>
              )}
              <div className="divide-y divide-slate-100">
                {students.map((st) => (
                  <div key={st.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono text-slate-500 mr-2">#{st.admissionNo}</span>
                      <span className="font-semibold text-slate-900">{st.fullName}</span>
                      <span className="text-slate-500 ml-2">({st.grade})</span>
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
                          className={`px-3 py-1 rounded-md font-semibold ${
                            attendanceMap[st.id] === status
                              ? status === "PRESENT"
                                ? "bg-emerald-700 text-white"
                                : status === "LATE"
                                ? "bg-amber-600 text-white"
                                : "bg-rose-700 text-white"
                              : "bg-slate-100 text-slate-600"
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

          {activeTab === "timetable" && (
            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Master Class Timetable</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="font-bold text-slate-900">08:00 AM — Mathematics</p>
                  <p className="text-slate-500 mt-1">Grade 8 East • Room B4</p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="font-bold text-slate-900">09:20 AM — Integrated Science</p>
                  <p className="text-slate-500 mt-1">Grade 8 East • Science Lab 1</p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="font-bold text-slate-900">11:00 AM — Kiswahili &amp; Fasihi</p>
                  <p className="text-slate-500 mt-1">Grade 8 East • Room B4</p>
                </div>
              </div>
            </section>
          )}

          {(activeTab === "notices" || activeTab === "executive") && (
            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-bold text-slate-900">Campus Noticeboard &amp; Broadcasts</h2>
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
                className="grid grid-cols-1 sm:grid-cols-4 gap-2.5"
              >
                <input
                  placeholder="Announcement Title"
                  value={newNoticeTitle}
                  onChange={(e) => setNewNoticeTitle(e.target.value)}
                  className="rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-xs"
                  required
                />
                <input
                  placeholder="Broadcast Message Details"
                  value={newNoticeBody}
                  onChange={(e) => setNewNoticeBody(e.target.value)}
                  className="sm:col-span-2 rounded-lg bg-slate-50 border border-slate-300 px-3 py-2 text-xs"
                  required
                />
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-white"
                >
                  Publish Notice
                </button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {notices.map((n) => (
                  <div key={n.id} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
                      {n.tag}
                    </span>
                    <p className="font-bold text-slate-900 mt-1.5">{n.title}</p>
                    <p className="text-slate-600 mt-1">{n.body}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-900 text-white border-t border-slate-800 grid grid-cols-5 text-[10px] font-medium">
                {(["executive", "admissions", "bursar", "attendance"] as ModuleId[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => selectModule(tab)}
            className={`py-2 flex flex-col items-center gap-1 capitalize ${
              activeTab === tab ? "text-emerald-400" : "text-slate-400"
            }`}
          >
            <ModuleIcon id={tab} className="w-4 h-4" />
            <span>{tab === "executive" ? "Home" : tab}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="py-2 flex flex-col items-center gap-1 text-slate-300"
        >
          <ModuleIcon id="staff" className="w-4 h-4" />
          <span>Modules</span>
        </button>
      </nav>
    </div>
  );
}
