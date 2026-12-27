import "dotenv/config";
import { Decimal } from "@prisma/client/runtime/library";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/db";

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { code: "KHS" },
    update: {},
    create: {
      name: "Kenya Highridge Academy",
      code: "KHS",
    },
  });

  const accounts = [
    { code: "1100-MPESA-CLEARING", name: "M-Pesa PayBill Clearing", type: "ASSET" },
    { code: "1200-BANK-KES", name: "Main School Bank Account (KES)", type: "ASSET" },
    { code: "1300-STUDENT-AR", name: "Student Fee Receivables", type: "RECEIVABLE" },
    { code: "2900-SUSPENSE-UNALLOCATED", name: "Unallocated Fee Suspense", type: "LIABILITY" },
    { code: "4000-TUITION-REV", name: "Tuition & Boarding Revenue", type: "REVENUE" },
  ];

  for (const acc of accounts) {
    await prisma.ledgerAccount.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: acc.code } },
      update: {},
      create: { tenantId: tenant.id, ...acc },
    });
  }

  const adminHash = await bcrypt.hash("@33559283Denish", 12);
  await prisma.user.upsert({
    where: { email: "draizosongo@gmail.com" },
    update: {
      passwordHash: adminHash,
      role: "SUPER_ADMIN",
      fullName: "Denish Osongo",
      phone: "254790080461",
    },
    create: {
      tenantId: tenant.id,
      email: "draizosongo@gmail.com",
      phone: "254790080461",
      fullName: "Denish Osongo",
      passwordHash: adminHash,
      role: "SUPER_ADMIN",
    },
  });

  const student1 = await prisma.student.upsert({
    where: { tenantId_admissionNo: { tenantId: tenant.id, admissionNo: "1001" } },
    update: {},
    create: {
      tenantId: tenant.id,
      admissionNo: "1001",
      fullName: "Amina Wanjiku",
      grade: "Grade 8",
      guardianTel: "254712345678",
    },
  });

  await prisma.feeInvoice.create({
    data: {
      tenantId: tenant.id,
      studentId: student1.id,
      term: "2026-TERM-1",
      description: "Term 1 Tuition & Activity Fees",
      amountKes: new Decimal("35000.00"),
    },
  });

  console.log("Seed completed: Tenant KHS, Chart of Accounts, Super Admin Denish Osongo, and Student 1001 ready.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
