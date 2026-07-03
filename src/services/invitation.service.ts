import { prisma } from "../config/prisma";
import { hashToken } from "../utils/tokens";
import { createAuditLog } from "./audit-log.service";

type AcceptInvitationInput = {
  inviteToken: string;
  userId: string;
};

export async function acceptInvitation(input: AcceptInvitationInput) {
  const tokenHash = hashToken(input.inviteToken);

  const invitation = await prisma.invitation.findFirst({
    where: {
      tokenHash,
    },
    include: {
      role: true,
      organization: true,
    },
  });
  

  if (!invitation) {
    throw new Error("INVITATION_NOT_FOUND");
  }

  if (invitation.status !== "PENDING") {
    throw new Error("INVITATION_NOT_PENDING");
  }

  if (invitation.revokedAt) {
    throw new Error("INVITATION_REVOKED");
  }

  if (invitation.expiresAt < new Date()) {
    throw new Error("INVITATION_EXPIRED");
  }

  const user = await prisma.user.findUnique({
    where: { id: input.userId },
  });

  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  if (user.email.toLowerCase() !== invitation.email.toLowerCase()) {
    throw new Error("INVITATION_EMAIL_MISMATCH");
  }

  const existingMembership = await prisma.membership.findUnique({
    where: {
      userId_organizationId: {
        userId: user.id,
        organizationId: invitation.organizationId,
      },
    },
  });


  if (existingMembership) {
    throw new Error("USER_ALREADY_MEMBER");
  }

  const result = await prisma.$transaction(async (tx) => {
    const membership = await tx.membership.create({
      data: {
        userId: user.id,
        organizationId: invitation.organizationId,
        roleId: invitation.roleId,
        status: "ACTIVE",
      },
      include: {
        role: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

      await createAuditLog({
        action: "INVITE_ACCEPTED",
        userId: user.id,
        organizationId: invitation.organizationId,
        targetType: "invitation",
        targetId: invitation.id,
        metadata: {
            email: user.email,
            roleName: invitation.role.name,
        },
        });

    const updatedInvitation = await tx.invitation.update({
      where: { id: invitation.id },
      data: {
        status: "ACCEPTED",
        acceptedAt: new Date(),
      },
    });

    return {
      membership,
      invitation: updatedInvitation,
    };
  });

  return result;
}