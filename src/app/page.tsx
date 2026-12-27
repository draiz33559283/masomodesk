"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PasswordResetModal from "@/components/PasswordResetModal";

const BRAND_LETTERS = ["M", "A", "S", "O", "M", "O", "D", "E", "S", "K"];

const SYSTEM_PILLARS = [
  {
    code: "GL-01",
    title: "Double-Entry Financial Core",
    desc: "Automated M-Pesa STK, PayBill C2B & Bank IPN ledger reconciliation in real time.",
  },
  {
    code: "CBC-02",
    title: "Unified Campus Intelligence",
    desc: "Admissions, CBC/8-4-4 assessments, biometric attendance & parent communications.",
  },
  {
    code: "RBAC-03",
    title: "Zero-Trust Multi-Tenant Security",
    desc: "Tenant-isolated school vaults with SMS/Email OTP recovery and audit trails.",
  },
];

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
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid credentials");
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
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "School code not found");
      const match = (
        data.studentBalances as Array<{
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
      const data = await res.json();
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
    <main className="min-h-screen bg-[#050811] text-slate-100 relative overflow-hidden flex flex-col justify-between">
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(99,102,241,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,185,129,0.12) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div className="absolute -top-36 -left-32 w-[480px] h-[480px] rounded-full bg-indigo-600/25 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-140px] right-[-100px] w-[520px] h-[520px] rounded-full bg-emerald-500/20 blur-[140px] pointer-events-none" />

      <header className="relative z-20 border-b border-white/10 bg-slate-950/60 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 via-cyan-400 to-indigo-500 p-[1.5px] shadow-lg shadow-emerald-500/20">
              <div className="w-full h-full rounded-[10px] bg-slate-950 flex items-center justify-center font-black text-xs text-emerald-400 tracking-tighter">
                MD
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold tracking-wider text-sm text-white">MASOMODESK</span>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  v2.0 CORE
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                By <span className="text-cyan-300 font-medium">Osongo Tech Solution</span> • Ruiru &amp; Nairobi
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 font-mono text-[11px] text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>DARAJA M-PESA &amp; BANK IPN ONLINE</span>
          </div>
        </div>
      </header>

      <div className="relative z-20 max-w-6xl w-full mx-auto px-6 py-10 md:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <section className="lg:col-span-7 space-y-7">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-400/25 text-indigo-300 text-xs font-medium">
            <span className="text-emerald-400">◆</span>
            <span>NEXT-GENERATION KENYAN SCHOOL ERP &amp; TREASURY ENGINE</span>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-mono uppercase tracking-[0.35em] text-slate-400">
              WELCOME TO THE FUTURE OF CAMPUS MANAGEMENT
            </p>

            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {BRAND_LETTERS.map((letter, idx) => (
                <span
                  key={idx}
                  className="w-8 h-9 sm:w-10 sm:h-11 rounded-lg bg-gradient-to-b from-slate-800/90 to-slate-950 border border-cyan-400/30 shadow-[0_0_20px_rgba(34,211,238,0.12)] flex items-center justify-center font-black text-base sm:text-lg text-cyan-200"
                >
                  {letter}
                </span>
              ))}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12] text-white pt-2">
              Precision School Operations.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-cyan-300 to-indigo-400">
                Zero Unreconciled Shillings.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300/90 max-w-xl leading-relaxed">
              Engineered by <strong className="text-white">Osongo Tech Solution</strong> —{" "}
              <span className="italic text-cyan-300">Innovation Beyond</span>. Built for Kenyan schools to unify CBC/8-4-4 academics, instant M-Pesa Express fee collection, and banking-grade double-entry accounting.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
            {SYSTEM_PILLARS.map((item) => (
              <div
                key={item.code}
                className="rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-cyan-400/30 p-4 backdrop-blur-md transition"
              >
                <span className="text-[10px] font-mono font-bold text-emerald-400 tracking-widest">
                  {item.code}
                </span>
                <h2 className="text-xs font-bold text-white mt-1">{item.title}</h2>
                <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="lg:col-span-5">
          <div className="rounded-3xl p-[1px] bg-gradient-to-b from-cyan-400/40 via-indigo-500/25 to-emerald-500/30 shadow-[0_25px_70px_rgba(0,0,0,0.75)]">
            <div className="rounded-[23px] bg-slate-950/90 backdrop-blur-2xl p-7 sm:p-8">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-white/10 mb-6 text-xs">
                <button
                  type="button"
                  onClick={() => setMode("staff")}
                  className={`py-2.5 rounded-xl font-semibold transition ${
                    mode === "staff"
                      ? "bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow-lg shadow-indigo-500/25"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Staff Command Login
                </button>
                <button
                  type="button"
                  onClick={() => setMode("parent")}
                  className={`py-2.5 rounded-xl font-semibold transition ${
                    mode === "parent"
                      ? "bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-500/25"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Parent M-Pesa Pay
                </button>
              </div>

              <div className="flex items-center gap-3.5 pb-5 mb-6 border-b border-white/10">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 p-[1.5px] shrink-0 shadow-md shadow-amber-500/20">
                  <div className="w-full h-full rounded-[14px] bg-slate-950 flex flex-col items-center justify-center">
                    <span className="text-base leading-none">🛡️</span>
                    <span className="text-[8px] font-black tracking-widest text-amber-400 mt-0.5">
                      KHS
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                    VERIFIED CAMPUS TENANT
                  </p>
                  <h2 className="text-base font-bold text-white tracking-wide">
                    KENYA HIGHRIDGE ACADEMY
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    {mode === "staff"
                      ? "Bursar, Principal & Admin Console"
                      : "Real-Time Balance & STK Express Gateway"}
                  </p>
                </div>
              </div>

              {mode === "staff" ? (
                <form onSubmit={handleStaffLogin} autoComplete="off" className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Staff Email Address
                    </label>
                                        <input
                      type="email"
                      autoComplete="off"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@school.ac.ke"
                      className="w-full rounded-xl bg-slate-900/90 border border-slate-700/80 focus:border-cyan-400 focus:outline-none px-4 py-3 text-sm text-white placeholder-slate-500 transition"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Security Password
                    </label>
                                        <input
                      type="password"
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full rounded-xl bg-slate-900/90 border border-slate-700/80 focus:border-cyan-400 focus:outline-none px-4 py-3 text-sm text-white placeholder-slate-500 transition"
                      required
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="rounded border-slate-600 bg-slate-900 accent-cyan-500"
                      />
                      <span>Keep session active</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowReset(true)}
                      className="text-amber-400 hover:text-amber-300 font-semibold transition"
                    >
                      Forgot Password? (OTP)
                    </button>
                  </div>

                  {loginError && (
                    <div className="text-xs text-rose-300 bg-rose-950/70 border border-rose-800/80 rounded-xl px-3.5 py-2.5 text-center">
                      {loginError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-cyan-600 to-emerald-600 hover:brightness-110 font-bold text-sm text-white tracking-wide shadow-lg shadow-cyan-500/20 transition disabled:opacity-50"
                  >
                    {loginLoading ? "Authenticating Vault..." : "Access Command Center →"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleStkPay} className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      School Code &amp; Student Admission No.
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        value={tenantCode}
                        onChange={(e) => setTenantCode(e.target.value.toUpperCase())}
                        placeholder="KHS"
                        className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2.5 text-xs font-mono text-center text-white focus:border-emerald-400 focus:outline-none"
                        required
                      />
                      <input
                        value={admissionNo}
                        onChange={(e) => setAdmissionNo(e.target.value)}
                        placeholder="1001"
                        className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2.5 text-xs font-mono text-center text-white focus:border-emerald-400 focus:outline-none"
                        required
                      />
                      <button
                        type="button"
                        onClick={handleCheckBalance}
                        className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition"
                      >
                        Verify
                      </button>
                    </div>
                  </div>

                  {studentInfo && (
                    <div className="rounded-xl bg-slate-900/90 border border-emerald-500/30 px-3.5 py-2.5 text-xs flex items-center justify-between">
                      <div>
                        <p className="font-bold text-white">{studentInfo.fullName}</p>
                        <p className="text-slate-400">{studentInfo.grade}</p>
                      </div>
                      <span className="font-mono font-bold text-amber-300">
                        Due: KES {studentInfo.balance}
                      </span>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      M-Pesa Phone Number
                    </label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0712345678"
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-xs font-mono text-white focus:border-emerald-400 focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Amount to Pay (KES)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={250000}
                      value={amountKes}
                      onChange={(e) => setAmountKes(e.target.value)}
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-xs font-mono text-white focus:border-emerald-400 focus:outline-none"
                      required
                    />
                  </div>

                  {payStatus && (
                    <div
                      className={`text-xs rounded-xl px-3.5 py-2.5 text-center ${
                        payStatus.type === "ok"
                          ? "bg-emerald-950/70 border border-emerald-700 text-emerald-300"
                          : "bg-rose-950/70 border border-rose-800 text-rose-300"
                      }`}
                    >
                      {payStatus.msg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={payLoading}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:brightness-110 font-bold text-sm text-white tracking-wide shadow-lg shadow-emerald-500/20 transition disabled:opacity-50"
                  >
                    {payLoading ? "Dispatching STK Prompt..." : "Pay Instantly via M-Pesa →"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </div>

      <footer className="relative z-20 border-t border-white/10 bg-slate-950/70 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <p>
            © 2026 <strong className="text-slate-200">Osongo Tech Solution</strong> • MasomoDesk Smart School ERP
          </p>
          <p className="font-mono text-[11px] text-emerald-400/90">
            Double-Entry Ledger • End-to-End TLS Encrypted
          </p>
        </div>
      </footer>

      {showReset && <PasswordResetModal onClose={() => setShowReset(false)} />}
    </main>
  );
}
