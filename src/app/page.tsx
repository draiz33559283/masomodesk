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
    <div className="min-h-screen relative overflow-hidden bg-[#060B19] text-slate-100 flex items-center justify-center p-4 sm:p-8 lg:p-12">
      {/* Futuristic Cyber-Grid & Ambient Aurora Glows */}
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(34,211,238,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.12) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />
      <div className="absolute -top-32 -left-28 w-[460px] h-[460px] rounded-full bg-cyan-500/20 blur-[130px] pointer-events-none" />
      <div className="absolute top-1/3 -right-28 w-[440px] h-[440px] rounded-full bg-indigo-600/25 blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-32 left-1/3 w-[480px] h-[340px] rounded-full bg-emerald-500/15 blur-[130px] pointer-events-none" />

      {/* Main Frosted Obsidian Glass Shell */}
      <main className="relative z-10 w-full max-w-6xl bg-slate-900/75 backdrop-blur-2xl rounded-3xl shadow-[0_30px_90px_-15px_rgba(0,0,0,0.85)] border border-cyan-500/20 overflow-hidden">
        {/* Top Navigation Bar */}
        <header className="px-6 sm:px-12 pt-7 pb-5 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-500 p-[1.5px] shadow-lg shadow-cyan-500/20">
              <div className="w-full h-full rounded-[10px] bg-slate-950 flex items-center justify-center font-black text-xs text-cyan-300 tracking-tight">
                MD
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-tight text-white">
                  MasomoDesk
                </span>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/30">
                  v2.0 CORE
                </span>
              </div>
              <span className="block text-xs text-slate-400">
                by <strong className="text-slate-200">Osongo Tech Solution</strong>
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-6 sm:gap-8 text-xs sm:text-sm font-medium text-slate-300">
            <a href="#top" className="text-cyan-300 font-semibold">
              Home
            </a>
            <a href="#features" className="hover:text-white transition">
              Features
            </a>
            <button
              type="button"
              onClick={() => jumpToAccess("parent")}
              className="hover:text-white transition"
            >
              M-Pesa Pay
            </button>
            <a href="mailto:draizosongo@gmail.com" className="hover:text-white transition">
              Contact
            </a>
          </nav>
        </header>

        {/* Futuristic Split Hero */}
        <section
          id="top"
          className="px-6 sm:px-12 py-10 md:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 font-mono text-[11px]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>NEXT-GEN KENYAN SCHOOL ERP</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white leading-[1.08] uppercase">
              MANAGE
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-teal-300 to-emerald-400">
                BETTER.
              </span>
            </h1>

            <p className="text-sm text-slate-300/90 leading-relaxed max-w-sm">
              All-in-one Kenyan school operations, CBC &amp; 8-4-4 academics, KEMIS records, and automated M-Pesa &amp; Bank fee reconciliation in one high-security workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => jumpToAccess("staff")}
                className="px-6 py-2.5 rounded-full border border-cyan-400/40 bg-slate-950/60 hover:border-cyan-300 text-xs font-bold tracking-wider uppercase text-cyan-200 hover:text-white transition"
              >
                Staff Login
              </button>
              <button
                type="button"
                onClick={() => jumpToAccess("parent")}
                className="px-7 py-2.5 rounded-full text-xs font-bold tracking-wider uppercase text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 transition bg-gradient-to-r from-cyan-400 to-emerald-400"
              >
                Pay Fees
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 flex justify-center lg:justify-end">
            <div className="p-4 rounded-3xl bg-slate-950/50 border border-slate-800/80 shadow-inner">
              <HeroBooksIllustration />
            </div>
          </div>
        </section>
        <section
          id="access-section"
          className="px-6 sm:px-12 py-10 bg-slate-950/60 border-t border-slate-800/90 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <div id="features" className="lg:col-span-6 space-y-4">
            <p className="text-xs font-mono font-bold uppercase tracking-widest text-cyan-400">
              Built for Kenyan Schools
            </p>
            <h2 className="text-2xl font-extrabold text-white tracking-tight">
              Zero Unreconciled Shillings. Complete Campus Control.
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Engineered by <strong className="text-white">Osongo Tech Solution</strong> (Ruiru &amp; Nairobi), MasomoDesk connects Safaricom M-Pesa Express, PayBill C2B (<code className="text-cyan-300">SCHOOL#ADM</code>), and Bank IPN transfers directly to a double-entry general ledger.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/30 transition">
                <p className="font-bold text-white">Double-Entry Fee Ledger</p>
                <p className="text-slate-400 mt-1">Instant STK Push, C2B matching &amp; official PDF receipts.</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/30 transition">
                <p className="font-bold text-white">KEMIS &amp; CBC / 8-4-4</p>
                <p className="text-slate-400 mt-1">One-click KEMIS exports, rubrics &amp; daily attendance SMS.</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/30 transition">
                <p className="font-bold text-white">KRA Statutory Payroll</p>
                <p className="text-slate-400 mt-1">SHIF 2.75%, Housing Levy 1.5%, NSSF &amp; PAYE schedules.</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/30 transition">
                <p className="font-bold text-white">Maker-Checker &amp; OTP</p>
                <p className="text-slate-400 mt-1">Dual approval for waivers/reversals &amp; SMS/Email OTP reset.</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-slate-900/90 rounded-2xl border border-slate-800 p-6 sm:p-7 shadow-xl">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-slate-950 border border-slate-800 mb-6 text-xs">
              <button
                type="button"
                onClick={() => setActivePanel("staff")}
                className={`py-2 rounded-full font-bold transition ${
                  activePanel === "staff"
                    ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Staff Portal Login
              </button>
              <button
                type="button"
                onClick={() => setActivePanel("parent")}
                className={`py-2 rounded-full font-bold transition ${
                  activePanel === "parent"
                    ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Parent M-Pesa Pay
              </button>
            </div>

            {activePanel === "staff" ? (
              <form onSubmit={handleStaffLogin} autoComplete="off" className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Staff Email Address
                  </label>
                  <input
                    type="email"
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@school.ac.ke"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none px-3.5 py-2.5 text-sm text-white placeholder-slate-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none px-3.5 py-2.5 text-sm text-white placeholder-slate-500"
                    required
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-950 accent-cyan-400"
                    />
                    <span>Keep session active</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowReset(true)}
                    className="text-cyan-400 hover:text-cyan-300 font-semibold"
                  >
                    Forgot Password? (OTP)
                  </button>
                </div>

                {loginError && (
                  <div className="text-xs text-rose-200 bg-rose-950/80 border border-rose-700/80 rounded-xl px-3.5 py-2.5 text-center font-medium">
                    {loginError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-2.5 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 hover:brightness-110 font-bold text-xs uppercase tracking-wider text-slate-950 shadow-lg shadow-cyan-500/20 transition disabled:opacity-50"
                >
                  {loginLoading ? "Authenticating Vault..." : "Sign In to Command Center"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleStkPay} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    School Code &amp; Student Admission No.
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      value={tenantCode}
                      onChange={(e) => setTenantCode(e.target.value.toUpperCase())}
                      placeholder="KHS"
                      className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-center text-white"
                      required
                    />
                    <input
                      value={admissionNo}
                      onChange={(e) => setAdmissionNo(e.target.value)}
                      placeholder="1001"
                      className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono text-center text-white"
                      required
                    />
                    <button
                      type="button"
                      onClick={handleCheckBalance}
                      className="rounded-xl bg-cyan-500 hover:bg-cyan-400 text-xs font-bold text-slate-950"
                    >
                      Verify
                    </button>
                  </div>
                </div>

                {studentInfo && (
                  <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/40 px-3.5 py-2 text-xs flex items-center justify-between">
                    <div>
                      <p className="font-bold text-white">{studentInfo.fullName}</p>
                      <p className="text-slate-400">{studentInfo.grade}</p>
                    </div>
                    <span className="font-mono font-bold text-emerald-300">
                      Due: KES {studentInfo.balance}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      M-Pesa Phone
                    </label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0712345678"
                      className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-xs font-mono text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Amount (KES)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={250000}
                      value={amountKes}
                      onChange={(e) => setAmountKes(e.target.value)}
                      placeholder="5000"
                      className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-xs font-mono text-white"
                      required
                    />
                  </div>
                </div>

                {payStatus && (
                  <div
                    className={`text-xs rounded-xl px-3.5 py-2 text-center font-medium ${
                      payStatus.type === "ok"
                        ? "bg-emerald-950/80 border border-emerald-700 text-emerald-200"
                        : "bg-rose-950/80 border border-rose-700 text-rose-200"
                    }`}
                  >
                    {payStatus.msg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={payLoading}
                  className="w-full py-2.5 rounded-full font-bold text-xs uppercase tracking-wider text-slate-950 shadow-lg shadow-emerald-500/20 transition disabled:opacity-50 bg-gradient-to-r from-cyan-400 to-emerald-400"
                >
                  {payLoading ? "Sending M-Pesa Prompt..." : "Pay Instantly via M-Pesa"}
                </button>
              </form>
            )}
          </div>
        </section>

        <footer className="px-6 sm:px-12 py-4 bg-slate-950/80 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            © 2026 <strong className="text-slate-200">Osongo Tech Solution</strong> • MasomoDesk ERP
          </span>
          <span className="font-mono text-[11px] text-cyan-400 font-semibold">
            Double-Entry Ledger • TLS Encrypted
          </span>
        </footer>
      </main>

      {showReset && <PasswordResetModal onClose={() => setShowReset(false)} />}
    </div>
  );
}
