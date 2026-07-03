import { prisma } from "../config/prisma";
import { AuditAction, Prisma } from "@prisma/client";

type CreateAuditLogInput = {
  action: AuditAction;
  userId?: string;
  organizationId?: string;
  targetType?: string;
  targetId?: string;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string;
  userAgent?: string;
};

export async function createAuditLog(input: CreateAuditLogInput) {
  return prisma.auditLog.create({
    data: {
      action: input.action,
      userId: input.userId,
      organizationId: input.organizationId,
      targetType: input.targetType,
      targetId: input.targetId,
      metadata: input.metadata,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
  });
}

export async function listOrganizationAuditLogs(organizationId: string) {
  return prisma.auditLog.findMany({
    where: {
      organizationId,
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
        },
      },
    },
  });
}