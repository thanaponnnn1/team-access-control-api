import { prisma } from "../config/prisma";
import { generateSecureToken } from "../utils/random";
import { hashToken } from "../utils/tokens";
import { createAuditLog } from "./audit-log.service";

type CreateInvitationInput = {
  organizationId: string;
  invitedByUserId: string;
  email: string;
  roleName: string;
  expiresInDays?: number;
};

type ChangeMemberRoleInput = {
  organizationId: string;
  memberId: string;
  roleName: string;
  actorUserId: string;
};

export async function listMembers(organizationId: string) {
  const members = await prisma.membership.findMany({
    where: {
      organizationId,
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          createdAt: true,
        },
      },
      role: {
        select: {
          id: true,
          name: true,
          description: true,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  return members;
}

export async function createInvitation(input: CreateInvitationInput) {
  const normalizedEmail = input.email.toLowerCase().trim();

  const organization = await prisma.organization.findUnique({
    where: { id: input.organizationId },
  });

  if (!organization) {
    throw new Error("ORGANIZATION_NOT_FOUND");
  }

  const role = await prisma.role.findUnique({
    where: { name: input.roleName },
  });

  if (!role) {
    throw new Error("ROLE_NOT_FOUND");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    const existingMembership = await prisma.membership.findUnique({
      where: {
        userId_organizationId: {
          userId: existingUser.id,
          organizationId: input.organizationId,
        },
      },
    });

    if (existingMembership) {
      throw new Error("USER_ALREADY_MEMBER");
    }
  }

  const pendingInvite = await prisma.invitation.findFirst({
    where: {
      organizationId: input.organizationId,
      email: normalizedEmail,
      status: "PENDING",
    },
  });

  if (pendingInvite) {
    throw new Error("PENDING_INVITATION_ALREADY_EXISTS");
  }

  const rawToken = generateSecureToken(24);
  const tokenHash = hashToken(rawToken);

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + (input.expiresInDays ?? 7));

  const invitation = await prisma.invitation.create({
    data: {
      organizationId: input.organizationId,
      email: normalizedEmail,
      roleId: role.id,
      tokenHash,
      status: "PENDING",
      expiresAt,
      invitedByUserId: input.invitedByUserId,
    },
    include: {
      role: {
        select: {
          id: true,
          name: true,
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
            action: "INVITE_CREATED",
            userId: input.invitedByUserId,
            organizationId: input.organizationId,
            targetType: "invitation",
            targetId: invitation.id,
            metadata: {
                email: normalizedEmail,
                roleName: role.name,
            },
            });

  return {
    invitation,
    inviteToken: rawToken,
  };
}

export async function changeMemberRole(input: ChangeMemberRoleInput & { actorUserId: string }) {
  const membership = await prisma.membership.findUnique({
    where: { id: input.memberId },
    include: {
      role: true,
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
        },
      },
    },
  });

  if (!membership) {
    throw new Error("MEMBERSHIP_NOT_FOUND");
  }

  if (membership.organizationId !== input.organizationId) {
    throw new Error("MEMBERSHIP_ORGANIZATION_MISMATCH");
  }

  if (membership.userId === input.actorUserId) {
    throw new Error("CANNOT_CHANGE_OWN_ROLE");
  }

  const newRole = await prisma.role.findUnique({
    where: { name: input.roleName },
  });

  if (!newRole) {
    throw new Error("ROLE_NOT_FOUND");
  }

  const previousRoleName = membership.role.name;

  if (previousRoleName === "owner" && newRole.name !== "owner") {
    const ownerCount = await prisma.membership.count({
      where: {
        organizationId: input.organizationId,
        status: "ACTIVE",
        role: {
          name: "owner",
        },
      },
    });

    if (ownerCount <= 1) {
      throw new Error("CANNOT_REMOVE_LAST_OWNER");
    }
  }

  const updatedMembership = await prisma.membership.update({
    where: { id: membership.id },
    data: {
      roleId: newRole.id,
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
        },
      },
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
            action: "ROLE_CHANGED",
            userId: input.actorUserId,
            organizationId: input.organizationId,
            targetType: "membership",
            targetId: updatedMembership.id,
            metadata: {
            memberUserId: updatedMembership.user.id,
            memberEmail: updatedMembership.user.email,
            oldRoleName: previousRoleName,
            newRoleName: updatedMembership.role.name,
            },                
        });

  return updatedMembership;
}