"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface StaffMember {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  isActive: boolean;
}

export default function UserManagementPanel({
  canManage,
  initialUsers,
}: {
  canManage: boolean;
  initialUsers: StaffMember[];
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("BURSAR");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  if (!canManage) return null;

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email, phone, role, password }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setStatus({ type: "err", text: data.error || "Could not create user" });
      return;
    }
    setStatus({ type: "ok", text: `Created user ${data.user.fullName} (${data.user.role})` });
    setFullName("");
    setEmail("");
    setPhone("");
    setPassword("");
    router.refresh();
  }

  return (
    <section id="staff-admin" className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-400">
          Admin User &amp; Access Control
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Create Bursar, Accountant, Teacher, or Admin accounts with initial passwords and SMS OTP numbers.
        </p>
      </div>

      <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <input
          placeholder="Full Name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
          required
        />
        <input
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
          required
        />
        <input
          placeholder="Phone (07XXXXXXXX)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
        >
          <option value="BURSAR">BURSAR</option>
          <option value="ACCOUNTANT">ACCOUNTANT</option>
          <option value="ADMIN">ADMIN</option>
          <option value="TEACHER">TEACHER</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
        </select>
        <input
          type="password"
          placeholder="Initial Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
          required
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition"
        >
          {busy ? "Creating..." : "+ Add User"}
        </button>
      </form>

      {status && (
        <p
          className={`text-xs rounded-lg px-3 py-2 ${
            status.type === "ok"
              ? "bg-emerald-950/70 text-emerald-300 border border-emerald-800"
              : "bg-rose-950/70 text-rose-300 border border-rose-800"
          }`}
        >
          {status.text}
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-2">Name</th>
              <th className="py-2">Email</th>
              <th className="py-2">Phone (SMS OTP)</th>
              <th className="py-2">Role</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {initialUsers.map((u) => (
              <tr key={u.id}>
                <td className="py-2 font-medium text-slate-200">{u.fullName}</td>
                <td className="py-2 font-mono">{u.email}</td>
                <td className="py-2 font-mono text-slate-400">{u.phone ?? "-"}</td>
                <td className="py-2">
                  <span className="px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 font-semibold">
                    {u.role}
                  </span>
                </td>
                <td className="py-2 text-emerald-400">{u.isActive ? "Active" : "Disabled"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
