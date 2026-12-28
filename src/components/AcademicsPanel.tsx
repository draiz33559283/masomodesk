"use client";

import { useEffect, useState } from "react";

interface AssessmentRow {
  id: string;
  term: string;
  subject: string;
  curriculum: "CBC" | "KCSE_844";
  score: string;
  gradeOrBand: string;
  student: { admissionNo: string; fullName: string; grade: string };
}

export default function AcademicsPanel() {
  const [records, setRecords] = useState<AssessmentRow[]>([]);
  const [admissionNo, setAdmissionNo] = useState("");
  const [term, setTerm] = useState("2026-TERM-1");
  const [subject, setSubject] = useState("Mathematics");
  const [curriculum, setCurriculum] = useState<"CBC" | "KCSE_844">("CBC");
  const [score, setScore] = useState("");
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string>("");

  async function loadRecords() {
    const res = await fetch("/api/assessments");
    if (res.ok) {
      const data = await res.json();
      setRecords(data.records || []);
    }
  }

  useEffect(() => {
    loadRecords();
  }, []);

  async function handleSaveMarks(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/assessments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        admissionNo,
        term,
        subject,
        curriculum,
        score: Number(score),
        remarks,
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMsg(data.error || "Failed to record score");
      return;
    }
    setMsg(`Saved: ${data.gradeOrBand}`);
    setScore("");
    setRemarks("");
    loadRecords();
  }

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
            Dual Curriculum Assessment Engine (CBC &amp; Self-Contained 8-4-4)
          </h2>
          <p className="text-xs text-slate-400">
            Auto-computes CBC performance bands (EE/ME/AE/BE) or KNEC 8-4-4 grades &amp; points.
          </p>
        </div>
        <a
          href="/api/students/kemis-export"
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition"
        >
          ↓ Export KEMIS CSV
        </a>
      </div>

      <form onSubmit={handleSaveMarks} className="grid grid-cols-1 sm:grid-cols-6 gap-3">
        <input
          placeholder="Adm No (1001)"
          value={admissionNo}
          onChange={(e) => setAdmissionNo(e.target.value)}
          className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono"
          required
        />
        <select
          value={curriculum}
          onChange={(e) => setCurriculum(e.target.value as "CBC" | "KCSE_844")}
          className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
        >
          <option value="CBC">CBC Rubric</option>
          <option value="KCSE_844">8-4-4 (KCSE)</option>
        </select>
        <input
          placeholder="Subject / Learning Area"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
          required
        />
        <input
          type="number"
          min={0}
          max={100}
          step="0.5"
          placeholder="Score (0-100)"
          value={score}
          onChange={(e) => setScore(e.target.value)}
          className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono"
          required
        />
        <input
          placeholder="Term (2026-TERM-1)"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono"
          required
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-amber-600 hover:bg-amber-500 px-4 py-2 text-xs font-bold text-white transition"
        >
          {busy ? "Saving..." : "+ Post Score"}
        </button>
      </form>

      {msg && <p className="text-xs text-emerald-300 font-medium">{msg}</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-2">Learner</th>
              <th className="py-2">Track</th>
              <th className="py-2">Subject</th>
              <th className="py-2 text-right">Score</th>
              <th className="py-2">Rubric / KCSE Grade</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {records.map((r) => (
              <tr key={r.id}>
                <td className="py-2.5">
                  <span className="font-mono text-cyan-300 mr-1.5">#{r.student.admissionNo}</span>
                  {r.student.fullName}
                </td>
                <td className="py-2.5 font-mono text-[11px]">{r.curriculum}</td>
                <td className="py-2.5">{r.subject}</td>
                <td className="py-2.5 text-right font-mono">{Number(r.score).toFixed(1)}%</td>
                <td className="py-2.5 font-bold text-emerald-300">{r.gradeOrBand}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
