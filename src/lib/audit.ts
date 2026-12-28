import { Prisma } from "@prisma/client";
import { prisma } from "./db";

function toJsonValue(val: unknown) {
  if (val === undefined || val === null) return undefined;
  return JSON.parse(JSON.stringify(val));
}

export async function recordAudit(
  params: {
    tenantId: string;
    actorId?: string | null;
    entity: string;
    entityId: string;
    action: string;
    oldValue?: unknown;
    newValue?: unknown;
  },
  tx?: Prisma.TransactionClient
) {
  const client = tx ?? prisma;
  await client.auditLog.create({
    data: {
      tenantId: params.tenantId,
      actorId: params.actorId ?? null,
      entity: params.entity,
      entityId: params.entityId,
      action: params.action,
      oldValue: toJsonValue(params.oldValue),
      newValue: toJsonValue(params.newValue),
    },
  });
}
