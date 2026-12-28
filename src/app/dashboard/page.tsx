import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import DashboardWorkspace, {
  AccountSummary,
  PaymentSummary,
  StaffSummary,
  StudentSummary,
} from "@/components/DashboardWorkspace";

interface RawAccount {
  id: string;
  code: string;
  name: string;
  type: string;
  lines: Array<{ debit: unknown; credit: unknown }>;
}

interface RawStudent {
  id: string;
  admissionNo: string;
  fullName: string;
  grade: string;
  guardianTel: string | null;
  invoices: Array<{ amountKes: unknown }>;
  payments: Array<{ amountKes: unknown }>;
}

interface RawPayment {
  id: string;
  channel: string;
  externalReceipt: string | null;
  checkoutRequestId: string | null;
  amountKes: unknown;
  status: string;
  createdAt: Date;
  student: { admissionNo: string; fullName: string } | null;
}

async function DashboardContent() {
  await connection();
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  const canManageUsers = session.role === "SUPER_ADMIN" || session.role === "ADMIN";

  const [accounts, payments, students, staffUsers] = (await Promise.all([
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
    canManageUsers
      ? prisma.user.findMany({
          where: { tenantId: session.tenantId },
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
            isActive: true,
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ])) as [RawAccount[], RawPayment[], RawStudent[], StaffSummary[]];

  const serializedAccounts: AccountSummary[] = accounts.map((acc) => ({
    id: acc.id,
    code: acc.code,
    name: acc.name,
    type: acc.type,
    debit: acc.lines.reduce((s, l) => s + Number(l.debit), 0),
    credit: acc.lines.reduce((s, l) => s + Number(l.credit), 0),
  }));

  const serializedStudents: StudentSummary[] = students.map((st) => {
    const billed = st.invoices.reduce((s, i) => s + Number(i.amountKes), 0);
    const paid = st.payments.reduce((s, p) => s + Number(p.amountKes), 0);
    return {
      id: st.id,
      admissionNo: st.admissionNo,
      fullName: st.fullName,
      grade: st.grade,
      guardianTel: st.guardianTel,
      billed,
      paid,
      balance: billed - paid,
    };
  });

  const serializedPayments: PaymentSummary[] = payments.map((p) => ({
    id: p.id,
    channel: p.channel,
    externalReceipt: p.externalReceipt,
    checkoutRequestId: p.checkoutRequestId,
    amountKes: String(p.amountKes),
    status: p.status,
    createdAt: p.createdAt.toISOString(),
    studentLabel: p.student ? `${p.student.admissionNo} — ${p.student.fullName}` : "UNALLOCATED",
  }));

  return (
    <DashboardWorkspace
      session={{
        tenantCode: session.tenantCode,
        role: session.role,
        fullName: session.fullName,
      }}
      accounts={serializedAccounts}
      students={serializedStudents}
      payments={serializedPayments}
      staffUsers={staffUsers}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#060913] text-slate-300 p-10">
          Loading MasomoDesk Command Center...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
