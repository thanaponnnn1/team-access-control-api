export function sanitizeSession(session: {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  revokedAt: Date | null;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: session.id,
    userAgent: session.userAgent,
    ipAddress: session.ipAddress,
    revokedAt: session.revokedAt,
    expiresAt: session.expiresAt,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  };
}

export function sanitizeInvitation(invitation: {
  id: string;
  organizationId: string;
  email: string;
  status: string;
  expiresAt: Date;
  acceptedAt: Date | null;
  revokedAt: Date | null;
  invitedByUserId: string;
  createdAt: Date;
  updatedAt: Date;
  role?: unknown;
  organization?: unknown;
}) {
  return {
    id: invitation.id,
    organizationId: invitation.organizationId,
    email: invitation.email,
    status: invitation.status,
    expiresAt: invitation.expiresAt,
    acceptedAt: invitation.acceptedAt,
    revokedAt: invitation.revokedAt,
    invitedByUserId: invitation.invitedByUserId,
    createdAt: invitation.createdAt,
    updatedAt: invitation.updatedAt,
    role: invitation.role,
    organization: invitation.organization,
  };
}

export function sanitizeMembership(membership: any) {
  return {
    id: membership.id,
    userId: membership.userId,
    organizationId: membership.organizationId,
    roleId: membership.roleId,
    status: membership.status,
    joinedAt: membership.joinedAt,
    createdAt: membership.createdAt,
    updatedAt: membership.updatedAt,
    user: membership.user,
    role: membership.role,
    organization: membership.organization,
  };
}