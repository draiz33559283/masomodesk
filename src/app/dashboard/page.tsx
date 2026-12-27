import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import SuspenseAllocator from "@/components/SuspenseAllocator";

interface LedgerLineRow {
  debit: unknown;
  credit: unknown;
}

interface LedgerAccountRow {
  id: string;
  code: string;
  name: string;
  type: string;
  lines: LedgerLineRow[];
}

interface PaymentRow {
  id: string;
  channel: string;
  externalReceipt: string | null;
  checkoutRequestId: string | null;
  amountKes: unknown;
  status: string;
  createdAt: Date;
  student: { admissionNo: string; fullName: string } | null;
}

interface StudentRow {
  id: string;
  admissionNo: string;
  fullName: string;
  grade: string;
  invoices: Array<{ amountKes: unknown }>;
  payments: Array<{ amountKes: unknown }>;
}

const SIDEBAR_MODULES = [
  "Executive Dashboard",
  "Admissions & SIS",
  "Academics & CBC/8-4-4",
  "Daily Attendance",
  "Timetable",
  "Bursar & M-Pesa Ledger",
  "HR & Payroll",
  "Library & Resources",
  "Transport & Boarding",
  "SMS / Noticeboard",
  "Audit & RBAC Settings",
];

const QUICK_TILES = [
  { label: "Student Admission", tag: "SIS", color: "bg-emerald-600 hover:bg-emerald-500", href: "#students" },
  { label: "Record / Reconcile Fee", tag: "M-Pesa", color: "bg-indigo-600 hover:bg-indigo-500", href: "#payments" },
  { label: "General Ledger", tag: "GL", color: "bg-sky-600 hover:bg-sky-500", href: "#ledger" },
  { label: "Student Attendance", tag: "Roll Call", color: "bg-teal-600 hover:bg-teal-500", href: "#notices" },
  { label: "Exam & Gradebook", tag: "CBC", color: "bg-amber-600 hover:bg-amber-500", href: "#notices" },
  { label: "Class Timetable", tag: "Schedule", color: "bg-violet-600 hover:bg-violet-500", href: "#notices" },
  { label: "Library Circulation", tag: "Books", color: "bg-rose-600 hover:bg-rose-500", href: "#notices" },
  { label: "Transport & Boarding", tag: "Campus", color: "bg-orange-600 hover:bg-orange-500", href: "#notices" },
];

async function DashboardContent() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  const [accounts, payments, students] = (await Promise.all([
    prisma.ledgerAccount.findMany({
      where: { tenantId: session.tenantId },
      include: { lines: true },
      orderBy: { code: "asc" },
    }),
    prisma.paymentIntent.findMany({
      where: { tenantId: session.tenantId },
      include: { student: true },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.student.findMany({
      where: { tenantId: session.tenantId },
      include: {
        invoices: true,
        payments: { where: { status: "POSTED" } },
      },
      orderBy: { admissionNo: "asc" },
    }),
  ])) as [LedgerAccountRow[], PaymentRow[], StudentRow[]];

  const totalCollected = payments
    .filter((p) => p.status === "POSTED")
    .reduce((sum, p) => sum + Number(p.amountKes), 0);

  const suspenseItems = payments
    .filter((p) => p.status === "SUSPENSE")
    .map((p) => ({
      id: p.id,
      channel: p.channel,
      externalReceipt: p.externalReceipt,
      amountKes: String(p.amountKes),
      createdAt: p.createdAt.toISOString(),
    }));

  const totalSuspense = suspenseItems.reduce((sum, p) => sum + Number(p.amountKes), 0);

  const totalReceivables = students.reduce((sum, st) => {
    const billed = st.invoices.reduce((s, i) => s + Number(i.amountKes), 0);
    const paid = st.payments.reduce((s, p) => s + Number(p.amountKes), 0);
    return sum + (billed - paid);
  }, 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-slate-900 border-r border-slate-800 p-4 justify-between">
        <div>
          <div className="pb-4 mb-4 border-b border-slate-800">
            <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
              Osongo Tech Solution
            </span>
            <h2 className="text-lg font-extrabold tracking-tight text-white">Masomo Desk ERP</h2>
            <p className="text-xs text-slate-400 mt-0.5">Campus: {session.tenantCode}</p>
          </div>
          <nav className="space-y-1">
            {SIDEBAR_MODULES.map((item, idx) => (
              <a
                key={item}
                href={idx === 5 ? "#ledger" : idx === 1 ? "#students" : "#top"}
                className={`block px-3 py-2 rounded-lg text-xs font-medium transition ${
                  idx === 0
                    ? "bg-emerald-600/20 text-emerald-300 border border-emerald-700/50"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                {item}
              </a>
            ))}
          </nav>
        </div>
        <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-500">
          <p>Masomo Desk v1.0 • Double-Entry Core</p>
          <p>© 2026 Osongo Tech Solution</p>
        </div>
      </aside>

      <main id="top" className="flex-1 p-6 md:p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto space-y-8">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <p className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">
                Masomo Desk ERP • {session.tenantCode} • Role: {session.role}
              </p>
              <h1 className="text-2xl font-bold mt-0.5">Executive & Bursar Command Center</h1>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium"
              >
                Parent M-Pesa Portal
              </Link>
              <form action="/api/auth/logout" method="POST">
                <button className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold">
                  Sign Out ({session.fullName})
                </button>
              </form>
            </div>
          </header>

          <section>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Campus Operations Quick Launch
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {QUICK_TILES.map((tile) => (
                <a
                  key={tile.label}
                  href={tile.href}
                  className={`${tile.color} rounded-xl p-4 text-white shadow transition flex flex-col justify-between min-h-[84px]`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-black/25 self-start px-2 py-0.5 rounded">
                    {tile.tag}
                  </span>
                  <span className="text-xs sm:text-sm font-bold mt-2">{tile.label}</span>
                </a>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-400 uppercase tracking-wider">Active Learners</p>
              <p className="text-2xl font-bold font-mono text-white mt-1">{students.length}</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-400 uppercase tracking-wider">Posted Collections</p>
              <p className="text-xl font-bold font-mono text-emerald-400 mt-1">
                KES {totalCollected.toLocaleString("en-KE", { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-400 uppercase tracking-wider">Fee Receivables</p>
              <p className="text-xl font-bold font-mono text-indigo-300 mt-1">
                KES {totalReceivables.toLocaleString("en-KE", { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-400 uppercase tracking-wider">Suspense Queue</p>
              <p className="text-xl font-bold font-mono text-amber-300 mt-1">
                KES {totalSuspense.toLocaleString("en-KE", { minimumFractionDigits: 2 })}
              </p>
            </div>
          </section>
          <section id="notices" className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-400">
                  School Noticeboard
                </h2>
                <span className="text-[11px] text-slate-400">Broadcasts</span>
              </div>
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                  <p className="font-semibold text-slate-200">Term 1 Automated Fee Reconciliation Live</p>
                  <p className="text-slate-400 mt-1">
                    All M-Pesa STK Push, PayBill C2B ({session.tenantCode}#ADM), and Bank IPN transfers now post directly to student ledgers.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-sky-400">
                  Academic Calendar & Deadlines
                </h2>
                <span className="text-[11px] text-slate-400">2026 Term 1</span>
              </div>
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-200">Mid-Term Fee Clearance Checkpoint</p>
                    <p className="text-slate-400 mt-0.5">Automated SMS reminders scheduled for arrears</p>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-sky-950 text-sky-300 font-mono font-semibold">
                    TERM 1
                  </span>
                </div>
              </div>
            </div>
          </section>

          <SuspenseAllocator tenantCode={session.tenantCode} suspensePayments={suspenseItems} />

          <section id="ledger" className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">
              General Ledger Trial Balance (KES)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2">Account Code</th>
                    <th className="py-2">Account Name</th>
                    <th className="py-2">Type</th>
                    <th className="py-2 text-right">Total Debit</th>
                    <th className="py-2 text-right">Total Credit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {accounts.map((acc) => {
                    const dr = acc.lines.reduce((s, l) => s + Number(l.debit), 0);
                    const cr = acc.lines.reduce((s, l) => s + Number(l.credit), 0);
                    return (
                      <tr key={acc.id}>
                        <td className="py-2.5 font-mono text-xs text-indigo-300">{acc.code}</td>
                        <td className="py-2.5">{acc.name}</td>
                        <td className="py-2.5 text-xs text-slate-400">{acc.type}</td>
                        <td className="py-2.5 text-right font-mono">{dr.toFixed(2)}</td>
                        <td className="py-2.5 text-right font-mono">{cr.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section id="students" className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Student Fee Ledger (KES)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2">Adm No.</th>
                    <th className="py-2">Student Name</th>
                    <th className="py-2">Grade</th>
                    <th className="py-2 text-right">Billed</th>
                    <th className="py-2 text-right">Paid</th>
                    <th className="py-2 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {students.map((st) => {
                    const billed = st.invoices.reduce((s, i) => s + Number(i.amountKes), 0);
                    const paid = st.payments.reduce((s, p) => s + Number(p.amountKes), 0);
                    return (
                      <tr key={st.id}>
                        <td className="py-2.5 font-mono">{st.admissionNo}</td>
                        <td className="py-2.5">{st.fullName}</td>
                        <td className="py-2.5">{st.grade}</td>
                        <td className="py-2.5 text-right font-mono">{billed.toFixed(2)}</td>
                        <td className="py-2.5 text-right font-mono text-emerald-400">{paid.toFixed(2)}</td>
                        <td className="py-2.5 text-right font-mono font-semibold">
                          {(billed - paid).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section id="payments" className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">
              M-Pesa & Bank Payment Feed
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2">Channel</th>
                    <th className="py-2">Receipt / Ref</th>
                    <th className="py-2">Student</th>
                    <th className="py-2">Status</th>
                    <th className="py-2 text-right">Amount (KES)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 text-xs font-medium">{p.channel}</td>
                      <td className="py-2.5 font-mono text-xs">
                        {p.externalReceipt ?? p.checkoutRequestId ?? "-"}
                      </td>
                      <td className="py-2.5">
                        {p.student ? `${p.student.admissionNo} — ${p.student.fullName}` : "UNALLOCATED"}
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium ${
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
                      <td className="py-2.5 text-right font-mono">{Number(p.amountKes).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-300 p-10">
          Loading Masomo Desk Ledger...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
