"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PasswordResetModal from "@/components/PasswordResetModal";

const SYSTEM_PILLARS = [
  {
    code: "GL-01",
    title: "Double-Entry Financial Core",
    desc: "Automated M-Pesa STK, PayBill C2B & Bank IPN ledger reconciliation in real time.",
  },
  {
    code: "CBC-02",
    title: "KEMIS & Dual Curriculum",
    desc: "Ministry of Education KEMIS exports, CBC rubrics, self-contained 8-4-4 & digital roll call.",
  },
  {
    code: "RBAC-03",
    title: "Governance & Statutory Payroll",
    desc: "Maker-Checker approvals, immutable audit logs, and KRA-compliant SHIF/Housing Levy payroll.",
  },
];

async function parseResponseSafely(res: Response) {
  const raw = await res.text();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return { error: `Server returned HTTP ${res.status}. Please retry in a moment.` };
  }
}
export default function WelcomePortal() {
  const router = useRouter();
  const [mode, setMode] = useState<"staff" | "parent">("staff");
  const [showReset, setShowReset] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [tenantCode, setTenantCode] = useState("");
  const [admissionNo, setAdmissionNo] = useState("");
  const [phone, setPhone] = useState("");
  const [amountKes, setAmountKes] = useState("");
  const [studentInfo, setStudentInfo] = useState<{
    fullName: string;
    grade: string;
    balance: string;
  } | null>(null);
  const [payLoading, setPayLoading] = useState(false);
  const [payStatus, setPayStatus] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  async function handleStaffLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await parseResponseSafely(res);
      if (!res.ok) throw new Error(data.error || `Sign in failed (HTTP ${res.status})`);
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoginLoading(false);
    }
  }
  async function handleCheckBalance() {
    setPayStatus(null);
    setStudentInfo(null);
    try {
      const res = await fetch(`/api/ledger/summary?tenant=${encodeURIComponent(tenantCode)}`);
      const data = await parseResponseSafely(res);
      if (!res.ok) throw new Error(data.error || "School code not found");
      const match = (
        (data.studentBalances ?? []) as Array<{
          admissionNo: string;
          fullName: string;
          grade: string;
          balance: string;
        }>
      ).find((s) => s.admissionNo.toUpperCase() === admissionNo.trim().toUpperCase());
      if (!match) throw new Error(`Admission #${admissionNo} not found`);
      setStudentInfo({ fullName: match.fullName, grade: match.grade, balance: match.balance });
      if (Number(match.balance) > 0) setAmountKes(String(Math.round(Number(match.balance))));
    } catch (err) {
      setPayStatus({
        type: "err",
        msg: err instanceof Error ? err.message : "Unable to fetch balance",
      });
    }
  }

  async function handleStkPay(e: React.FormEvent) {
    e.preventDefault();
    setPayLoading(true);
    setPayStatus(null);
    try {
      const res = await fetch("/api/payments/mpesa/stk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantCode,
          admissionNo,
          phone,
          amountKes: Number(amountKes),
        }),
      });
      const data = await parseResponseSafely(res);
      if (!res.ok) throw new Error(data.error || "Payment initiation failed");
      setPayStatus({
        type: "ok",
        msg: `${data.customerMessage} (Ref: ${data.checkoutRequestId})`,
      });
    } catch (err) {
      setPayStatus({
        type: "err",
        msg: err instanceof Error ? err.message : "STK Push failed",
      });
    } finally {
      setPayLoading(false);
    }
  }
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs tracking-tight">
              MD
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-base text-slate-900">MasomoDesk ERP</span>
                <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                  Enterprise v2.0
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Engineered by <strong className="text-slate-700">Osongo Tech Solution</strong> • Ruiru &amp; Nairobi
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 font-mono text-[11px] text-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            <span>M-PESA DARAJA &amp; BANK IPN ONLINE</span>
          </div>
        </div>
      </header>

      <div className="max-w-6xl w-full mx-auto px-6 py-10 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <section className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-slate-900 text-white text-xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>Kenyan School Management &amp; Treasury Platform</span>
          </div>

          <div className="space-y-4">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12] text-slate-900">
              Precision School Operations.{" "}
              <span className="text-emerald-700">Zero Unreconciled Shillings.</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed">
              Built by <strong className="text-slate-900">Osongo Tech Solution</strong> for Kenyan schools to unify CBC &amp; 8-4-4 academics, instant M-Pesa Express &amp; PayBill C2B fee reconciliation, KEMIS reporting, and double-entry accounting.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {SYSTEM_PILLARS.map((item) => (
              <div
                key={item.code}
                className="rounded-xl bg-white border border-slate-200 p-4 shadow-xs"
              >
                <span className="text-[11px] font-mono font-bold text-emerald-700">
                  {item.code}
                </span>
                <h2 className="text-xs font-bold text-slate-900 mt-1">{item.title}</h2>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="lg:col-span-5">
          <div className="rounded-2xl bg-white border border-slate-200 shadow-lg p-6 sm:p-8">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200 mb-6 text-xs">
              <button
                type="button"
                onClick={() => setMode("staff")}
                className={`py-2.5 rounded-lg font-semibold transition ${
                  mode === "staff"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Staff Portal Login
              </button>
              <button
                type="button"
                onClick={() => setMode("parent")}
                className={`py-2.5 rounded-lg font-semibold transition ${
                  mode === "parent"
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Parent M-Pesa Pay
              </button>
            </div>

            <div className="flex items-center gap-3.5 pb-5 mb-6 border-b border-slate-200">
              <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex flex-col items-center justify-center shrink-0">
                <span className="text-xs font-extrabold tracking-wider text-emerald-400">KHS</span>
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-semibold">
                  Verified School Tenant
                </p>
                <h2 className="text-base font-bold text-slate-900">
                  Kenya Highridge Academy
                </h2>
                <p className="text-xs text-slate-500">
                  {mode === "staff"
                    ? "Principal, Bursar & Administrator Console"
                    : "Real-Time Fee Balance & STK Express Gateway"}
                </p>
              </div>
            </div>

            {mode === "staff" ? (
              <form onSubmit={handleStaffLogin} autoComplete="off" className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Staff Email Address
                  </label>
                  <input
                    type="email"
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@school.ac.ke"
                    className="w-full rounded-lg bg-slate-50 border border-slate-300 focus:border-slate-900 focus:bg-white focus:outline-none px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-lg bg-slate-50 border border-slate-300 focus:border-slate-900 focus:bg-white focus:outline-none px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition"
                    required
                  />
                </div>

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="rounded border-slate-300 accent-slate-900"
                    />
                    <span>Keep session active</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowReset(true)}
                    className="text-emerald-700 hover:text-emerald-800 font-semibold transition"
                  >
                    Forgot Password? (OTP)
                  </button>
                </div>

                {loginError && (
                  <div className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5 text-center font-medium">
                    {loginError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 font-semibold text-sm text-white transition disabled:opacity-50"
                >
                  {loginLoading ? "Signing in..." : "Sign In to Command Center"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleStkPay} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    School Code &amp; Student Admission No.
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      value={tenantCode}
                      onChange={(e) => setTenantCode(e.target.value.toUpperCase())}
                      placeholder="KHS"
                      className="rounded-lg bg-slate-50 border border-slate-300 px-3 py-2.5 text-xs font-mono text-center text-slate-900 focus:border-emerald-700 focus:outline-none"
                      required
                    />
                    <input
                      value={admissionNo}
                      onChange={(e) => setAdmissionNo(e.target.value)}
                      placeholder="1001"
                      className="rounded-lg bg-slate-50 border border-slate-300 px-3 py-2.5 text-xs font-mono text-center text-slate-900 focus:border-emerald-700 focus:outline-none"
                      required
                    />
                    <button
                      type="button"
                      onClick={handleCheckBalance}
                      className="rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white transition"
                    >
                      Verify
                    </button>
                  </div>
                </div>

                {studentInfo && (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900">{studentInfo.fullName}</p>
                      <p className="text-slate-600">{studentInfo.grade}</p>
                    </div>
                    <span className="font-mono font-bold text-emerald-800">
                      Due: KES {studentInfo.balance}
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    M-Pesa Phone Number
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0712345678"
                    className="w-full rounded-lg bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-xs font-mono text-slate-900 focus:border-emerald-700 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Amount to Pay (KES)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={250000}
                    value={amountKes}
                    onChange={(e) => setAmountKes(e.target.value)}
                    placeholder="5000"
                    className="w-full rounded-lg bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-xs font-mono text-slate-900 focus:border-emerald-700 focus:outline-none"
                    required
                  />
                </div>

                {payStatus && (
                  <div
                    className={`text-xs rounded-lg px-3.5 py-2.5 text-center font-medium ${
                      payStatus.type === "ok"
                        ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                        : "bg-rose-50 border border-rose-200 text-rose-800"
                    }`}
                  >
                    {payStatus.msg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={payLoading}
                  className="w-full py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 font-semibold text-sm text-white transition disabled:opacity-50"
                >
                  {payLoading ? "Sending M-Pesa Prompt..." : "Pay Instantly via M-Pesa"}
                </button>
              </form>
            )}
          </div>
        </section>
      </div>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            © 2026 <strong className="text-slate-800">Osongo Tech Solution</strong> • MasomoDesk Enterprise School ERP
          </p>
          <p className="font-mono text-[11px] text-emerald-700 font-medium">
            Double-Entry Ledger • TLS Encrypted
          </p>
        </div>
      </footer>

      {showReset && <PasswordResetModal onClose={() => setShowReset(false)} />}
    </main>
  );
}
