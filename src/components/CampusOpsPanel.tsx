"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface PayrollRow {
  id: string;
  fullName: string;
  tscNumber: string | null;
  department: string;
  gross: string;
  nssf: string;
  shif: string;
  housingLevyEmp: string;
  paye: string;
  sacco: string;
  netPay: string;
}

interface LoanRow {
  id: string;
  bookTitle: string;
  accessionNo: string;
  dueDate: string;
  returnedAt: string | null;
  student: { admissionNo: string; fullName: string };
}

interface TransportRow {
  id: string;
  routeName: string;
  vehicleReg: string;
  termFeeKes: string;
  student: { admissionNo: string; fullName: string; grade: string };
}

export default function CampusOpsPanel({ section }: { section: "hr" | "library" | "transport" }) {
  const router = useRouter();
  const [payroll, setPayroll] = useState<PayrollRow[]>([]);
  const [loans, setLoans] = useState<LoanRow[]>([]);
  const [routes, setRoutes] = useState<TransportRow[]>([]);
  const [msg, setMsg] = useState("");

  const [staffName, setStaffName] = useState("");
  const [tscNo, setTscNo] = useState("");
  const [dept, setDept] = useState("Academics");
  const [basicSalary, setBasicSalary] = useState("");
  const [allowances, setAllowances] = useState("0");

  const [libAdm, setLibAdm] = useState("");
  const [bookTitle, setBookTitle] = useState("");
  const [accNo, setAccNo] = useState("");

  const [trAdm, setTrAdm] = useState("");
  const [routeName, setRouteName] = useState("Ruiru - Thika Superhighway");
  const [vehReg, setVehReg] = useState("KDG 412B");
  const [trFee, setTrFee] = useState("8500");

  async function refreshData() {
    if (section === "hr") {
      const res = await fetch("/api/hr/payroll");
      if (res.ok) setPayroll((await res.json()).payrollRun || []);
    } else if (section === "library") {
      const res = await fetch("/api/library");
      if (res.ok) setLoans((await res.json()).loans || []);
    } else {
      const res = await fetch("/api/transport");
      if (res.ok) setRoutes((await res.json()).allocations || []);
    }
  }

  useEffect(() => {
    refreshData();
  }, [section]);
  if (section === "hr") {
    return (
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-teal-400">
            HR &amp; Kenyan Statutory Payroll (SHIF 2.75%, Housing Levy 1.5%, NSSF &amp; PAYE)
          </h2>
          <p className="text-xs text-slate-400">
            Add staff members to auto-compute net payslips using date-effective statutory rates.
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch("/api/hr/payroll", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                fullName: staffName,
                tscNumber: tscNo,
                department: dept,
                basicSalaryKes: Number(basicSalary),
                allowancesKes: Number(allowances || 0),
              }),
            });
            if (res.ok) {
              setStaffName("");
              setTscNo("");
              setBasicSalary("");
              setMsg("Staff payroll record added.");
              refreshData();
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-6 gap-2.5"
        >
          <input placeholder="Staff Name" value={staffName} onChange={(e) => setStaffName(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs" required />
          <input placeholder="TSC No (Optional)" value={tscNo} onChange={(e) => setTscNo(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono" />
          <input placeholder="Department" value={dept} onChange={(e) => setDept(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs" required />
          <input type="number" placeholder="Basic Salary (KES)" value={basicSalary} onChange={(e) => setBasicSalary(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono" required />
          <input type="number" placeholder="Allowances (KES)" value={allowances} onChange={(e) => setAllowances(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono" />
          <button type="submit" className="rounded-xl bg-teal-600 hover:bg-teal-500 text-xs font-bold text-white py-2">
            + Add to Payroll
          </button>
        </form>
        {msg && <p className="text-xs text-emerald-300">{msg}</p>}

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2">Staff</th>
                <th className="py-2 text-right">Gross</th>
                <th className="py-2 text-right">NSSF</th>
                <th className="py-2 text-right">SHIF (2.75%)</th>
                <th className="py-2 text-right">Housing (1.5%)</th>
                <th className="py-2 text-right">PAYE</th>
                <th className="py-2 text-right">Net Pay (KES)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {payroll.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 font-medium text-white">{p.fullName} <span className="text-slate-400">({p.department})</span></td>
                  <td className="py-2.5 text-right font-mono">{p.gross}</td>
                  <td className="py-2.5 text-right font-mono text-slate-400">{p.nssf}</td>
                  <td className="py-2.5 text-right font-mono text-slate-400">{p.shif}</td>
                  <td className="py-2.5 text-right font-mono text-slate-400">{p.housingLevyEmp}</td>
                  <td className="py-2.5 text-right font-mono text-rose-300">{p.paye}</td>
                  <td className="py-2.5 text-right font-mono font-bold text-emerald-400">{p.netPay}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (section === "library") {
    return (
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-rose-400">
          Library Circulation (Overdue/Lost Fines Auto-Post to Fee Ledger)
        </h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch("/api/library", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ admissionNo: libAdm, bookTitle, accessionNo: accNo }),
            });
            if (res.ok) {
              setLibAdm("");
              setBookTitle("");
              setAccNo("");
              refreshData();
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3"
        >
          <input placeholder="Adm No (1001)" value={libAdm} onChange={(e) => setLibAdm(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono" required />
          <input placeholder="Textbook / ISBN Title" value={bookTitle} onChange={(e) => setBookTitle(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs" required />
          <input placeholder="Accession / QR No" value={accNo} onChange={(e) => setAccNo(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono" required />
          <button type="submit" className="rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white py-2">
            + Issue Book
          </button>
        </form>

        <div className="divide-y divide-slate-800 text-xs">
          {loans.map((l) => (
            <div key={l.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-cyan-300 mr-2">#{l.student.admissionNo}</span>
                <strong className="text-white">{l.bookTitle}</strong> ({l.accessionNo})
              </div>
              {l.returnedAt ? (
                <span className="text-emerald-400 font-semibold">Returned</span>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/library", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ loanId: l.id, fineKes: 0 }),
                      });
                      refreshData();
                    }}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white"
                  >
                    Return Clean
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/library", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ loanId: l.id, fineKes: 500 }),
                      });
                      refreshData();
                      router.refresh();
                    }}
                    className="px-2.5 py-1 rounded bg-amber-700 hover:bg-amber-600 text-white"
                  >
                    Bill KES 500 Fine
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
      <h2 className="text-sm font-bold uppercase tracking-wider text-orange-400">
        Transport Routes &amp; Auto-Billing to Bursar Ledger
      </h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await fetch("/api/transport", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              admissionNo: trAdm,
              routeName,
              vehicleReg: vehReg,
              termFeeKes: Number(trFee),
            }),
          });
          if (res.ok) {
            setTrAdm("");
            setMsg("Route assigned & term fee invoiced to Bursar ledger.");
            refreshData();
            router.refresh();
          }
        }}
        className="grid grid-cols-1 sm:grid-cols-5 gap-2.5"
      >
        <input placeholder="Adm No (1001)" value={trAdm} onChange={(e) => setTrAdm(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono" required />
        <input placeholder="Route Name" value={routeName} onChange={(e) => setRouteName(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs" required />
        <input placeholder="Vehicle Reg" value={vehReg} onChange={(e) => setVehReg(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono" required />
        <input type="number" placeholder="Term Fee (KES)" value={trFee} onChange={(e) => setTrFee(e.target.value)} className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono" required />
        <button type="submit" className="rounded-xl bg-orange-600 hover:bg-orange-500 text-xs font-bold text-white py-2">
          + Assign &amp; Bill
        </button>
      </form>
      {msg && <p className="text-xs text-emerald-300">{msg}</p>}

      <div className="divide-y divide-slate-800 text-xs">
        {routes.map((r) => (
          <div key={r.id} className="py-2.5 flex justify-between">
            <span>
              <strong className="font-mono text-cyan-300">#{r.student.admissionNo}</strong>{" "}
              {r.student.fullName} — {r.routeName} ({r.vehicleReg})
            </span>
            <span className="font-mono text-amber-300">
              KES {Number(r.termFeeKes).toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
