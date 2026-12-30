"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PasswordResetModal from "@/components/PasswordResetModal";
import HeroBooksIllustration from "@/components/HeroBooksIllustration";

async function parseResponseSafely(res: Response) {
  const raw = await res.text();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return { error: `Server returned HTTP ${res.status}. Please retry.` };
  }
}

export default function WelcomePortal() {
  const router = useRouter();
  const [activePanel, setActivePanel] = useState<"staff" | "parent">("staff");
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

  function jumpToAccess(panel: "staff" | "parent") {
    setActivePanel(panel);
    document.getElementById("access-section")?.scrollIntoView({ behavior: "smooth" });
  }
  return (
    <div className="min-h-screen relative overflow-hidden bg-[#F4F7FB] text-slate-900 flex items-center justify-center p-4 sm:p-8 lg:p-12">
      <div
        className="absolute -top-24 -left-24 w-[440px] h-[380px] rounded-full opacity-75 pointer-events-none"
        style={{ background: "linear-gradient(135deg, #BAE6FD 0%, #E9D5FF 100%)" }}
      />
      <div
        className="absolute -bottom-28 -left-20 w-[300px] h-[380px] rounded-full opacity-80 pointer-events-none"
        style={{ background: "linear-gradient(180deg, #38BDF8 0%, #2DD4BF 100%)" }}
      />
      <div
        className="absolute -bottom-32 left-1/3 w-[520px] h-[320px] rounded-full opacity-70 pointer-events-none"
        style={{ background: "linear-gradient(90deg, #BBF7D0 0%, #FEF08A 100%)" }}
      />
      <div
        className="absolute top-1/4 -right-24 w-[420px] h-[520px] rounded-full opacity-75 pointer-events-none"
        style={{ background: "linear-gradient(180deg, #FED7AA 0%, #FECDD3 100%)" }}
      />
      <div
        className="absolute inset-0 opacity-35 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(#94A3B8 1.25px, transparent 1.25px)",
          backgroundSize: "18px 18px",
        }}
      />

      <main className="relative z-10 w-full max-w-6xl bg-white rounded-3xl shadow-[0_25px_70px_-15px_rgba(15,23,42,0.16)] border border-white/80 overflow-hidden">
        <header className="px-6 sm:px-12 pt-7 pb-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-extrabold text-xs tracking-tight">
              MD
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-slate-900">
                MasomoDesk
              </span>
              <span className="hidden sm:inline text-xs text-slate-400 ml-2">
                by Osongo Tech Solution
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-6 sm:gap-8 text-xs sm:text-sm font-medium text-slate-600">
            <a href="#top" className="text-slate-900 font-semibold">
              Home
            </a>
            <a href="#features" className="hover:text-slate-900 transition">
              Features
            </a>
            <button
              type="button"
              onClick={() => jumpToAccess("parent")}
              className="hover:text-slate-900 transition"
            >
              M-Pesa Pay
            </button>
            <a href="mailto:draizosongo@gmail.com" className="hover:text-slate-900 transition">
              Contact
            </a>
          </nav>
        </header>

        <section
          id="top"
          className="px-6 sm:px-12 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          <div className="lg:col-span-5 space-y-5">
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-slate-800 leading-[1.08] uppercase">
              MANAGE
              <br />
              BETTER<span className="text-teal-500">.</span>
            </h1>

            <p className="text-sm text-slate-500 leading-relaxed max-w-sm">
              All-in-one Kenyan school operations, CBC &amp; 8-4-4 academics, KEMIS records, and automated M-Pesa &amp; Bank fee reconciliation in one clean workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => jumpToAccess("staff")}
                className="px-6 py-2.5 rounded-full border border-slate-300 hover:border-slate-800 text-xs font-bold tracking-wider uppercase text-slate-700 hover:text-slate-900 transition"
              >
                Staff Login
              </button>
              <button
                type="button"
                onClick={() => jumpToAccess("parent")}
                className="px-7 py-2.5 rounded-full text-xs font-bold tracking-wider uppercase text-white shadow-md shadow-teal-500/25 hover:brightness-105 transition"
                style={{ background: "linear-gradient(90deg, #2DD4BF 0%, #38BDF8 100%)" }}
              >
                Pay Fees
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 flex justify-center lg:justify-end">
            <HeroBooksIllustration />
          </div>
        </section>
        <section
          id="access-section"
          className="px-6 sm:px-12 py-10 bg-slate-50/80 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <div id="features" className="lg:col-span-6 space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-600">
              Built for Kenyan Schools
            </p>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Zero Unreconciled Shillings. Complete Campus Control.
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Engineered by <strong>Osongo Tech Solution</strong> (Ruiru &amp; Nairobi), MasomoDesk connects Safaricom M-Pesa Express, PayBill C2B (<code>SCHOOL#ADM</code>), and Bank IPN transfers directly to a double-entry general ledger.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80">
                <p className="font-bold text-slate-900">Double-Entry Fee Ledger</p>
                <p className="text-slate-500 mt-1">Instant STK Push, C2B matching &amp; official PDF receipts.</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80">
                <p className="font-bold text-slate-900">KEMIS &amp; CBC / 8-4-4</p>
                <p className="text-slate-500 mt-1">One-click KEMIS exports, rubrics &amp; daily attendance SMS.</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80">
                <p className="font-bold text-slate-900">KRA Statutory Payroll</p>
                <p className="text-slate-500 mt-1">SHIF 2.75%, Housing Levy 1.5%, NSSF &amp; PAYE schedules.</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80">
                <p className="font-bold text-slate-900">Maker-Checker &amp; OTP</p>
                <p className="text-slate-500 mt-1">Dual approval for waivers/reversals &amp; SMS/Email OTP reset.</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-sm">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-slate-100 mb-6 text-xs">
              <button
                type="button"
                onClick={() => setActivePanel("staff")}
                className={`py-2 rounded-full font-bold transition ${
                  activePanel === "staff"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Staff Portal Login
              </button>
              <button
                type="button"
                onClick={() => setActivePanel("parent")}
                className={`py-2 rounded-full font-bold transition ${
                  activePanel === "parent"
                    ? "bg-teal-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Parent M-Pesa Pay
              </button>
            </div>

            {activePanel === "staff" ? (
              <form onSubmit={handleStaffLogin} autoComplete="off" className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Staff Email Address
                  </label>
                  <input
                    type="email"
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@school.ac.ke"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-slate-900 focus:bg-white focus:outline-none px-3.5 py-2.5 text-sm text-slate-900"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 focus:border-slate-900 focus:bg-white focus:outline-none px-3.5 py-2.5 text-sm text-slate-900"
                    required
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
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
                    className="text-teal-700 hover:text-teal-800 font-semibold"
                  >
                    Forgot Password? (OTP)
                  </button>
                </div>

                {loginError && (
                  <div className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 text-center font-medium">
                    {loginError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 font-bold text-xs uppercase tracking-wider text-white transition disabled:opacity-50"
                >
                  {loginLoading ? "Signing in..." : "Sign In to Command Center"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleStkPay} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    School Code &amp; Student Admission No.
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      value={tenantCode}
                      onChange={(e) => setTenantCode(e.target.value.toUpperCase())}
                      placeholder="KHS"
                      className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs font-mono text-center text-slate-900"
                      required
                    />
                    <input
                      value={admissionNo}
                      onChange={(e) => setAdmissionNo(e.target.value)}
                      placeholder="1001"
                      className="rounded-xl bg-slate-50 border border-slate-300 px-3 py-2 text-xs font-mono text-center text-slate-900"
                      required
                    />
                    <button
                      type="button"
                      onClick={handleCheckBalance}
                      className="rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white"
                    >
                      Verify
                    </button>
                  </div>
                </div>

                {studentInfo && (
                  <div className="rounded-xl bg-teal-50 border border-teal-200 px-3.5 py-2 text-xs flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900">{studentInfo.fullName}</p>
                      <p className="text-slate-600">{studentInfo.grade}</p>
                    </div>
                    <span className="font-mono font-bold text-teal-800">
                      Due: KES {studentInfo.balance}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      M-Pesa Phone
                    </label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0712345678"
                      className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2 text-xs font-mono text-slate-900"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Amount (KES)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={250000}
                      value={amountKes}
                      onChange={(e) => setAmountKes(e.target.value)}
                      placeholder="5000"
                      className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2 text-xs font-mono text-slate-900"
                      required
                    />
                  </div>
                </div>

                {payStatus && (
                  <div
                    className={`text-xs rounded-xl px-3.5 py-2 text-center font-medium ${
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
                  className="w-full py-2.5 rounded-full font-bold text-xs uppercase tracking-wider text-white shadow-md shadow-teal-500/20 transition disabled:opacity-50"
                  style={{ background: "linear-gradient(90deg, #2DD4BF 0%, #38BDF8 100%)" }}
                >
                  {payLoading ? "Sending M-Pesa Prompt..." : "Pay Instantly via M-Pesa"}
                </button>
              </form>
            )}
          </div>
        </section>

        <footer className="px-6 sm:px-12 py-4 bg-white border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            © 2026 <strong className="text-slate-800">Osongo Tech Solution</strong> • MasomoDesk ERP
          </span>
          <span className="font-mono text-[11px] text-teal-700 font-semibold">
            Double-Entry Ledger • TLS Encrypted
          </span>
        </footer>
      </main>

      {showReset && <PasswordResetModal onClose={() => setShowReset(false)} />}
    </div>
  );
}
