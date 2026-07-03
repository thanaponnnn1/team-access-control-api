import crypto from "crypto";
import { prisma } from "../config/prisma";
import { comparePassword, hashPassword } from "../utils/password";
import { createAuditLog } from "./audit-log.service";
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/tokens";
import { toSlug } from "../utils/slug";

type SignupInput = {
  email: string;
  password: string;
  fullName: string;
  organizationName: string;
};

type LoginInput = {
  email: string;
  password: string;
  userAgent?: string;
  ipAddress?: string;
};

type RefreshInput = {
  refreshToken: string;
  userAgent?: string;
  ipAddress?: string;
};

type LogoutInput = {
  refreshToken: string;
};

export async function signup(input: SignupInput) {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existingUser) {
    throw new Error("EMAIL_ALREADY_EXISTS");
  }

  const ownerRole = await prisma.role.findUnique({
    where: { name: "owner" },
  });

  if (!ownerRole) {
    throw new Error("OWNER_ROLE_NOT_FOUND");
  }

  const passwordHash = await hashPassword(input.password);

  const baseSlug = toSlug(input.organizationName);
  const uniqueSlug = `${baseSlug}-${Date.now()}`;

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: input.fullName,
      },
    });

    const organization = await tx.organization.create({
      data: {
        name: input.organizationName,
        slug: uniqueSlug,
      },
    });

    const membership = await tx.membership.create({
      data: {
        userId: user.id,
        organizationId: organization.id,
        roleId: ownerRole.id,
      },
    });

    return { user, organization, membership };
  });

  return result;
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user || !user.isActive) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const isPasswordValid = await comparePassword(input.password, user.passwordHash);

  if (!isPasswordValid) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const tempSessionId = cryptoRandomId();

  const refreshToken = signRefreshToken({
    sessionId: tempSessionId,
    userId: user.id,
  });

  const refreshTokenHash = hashToken(refreshToken);

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  const session = await prisma.session.create({
    data: {
      id: tempSessionId,
      userId: user.id,
      refreshTokenHash,
      userAgent: input.userAgent,
      ipAddress: input.ipAddress,
      expiresAt,
    },
  }
);
    await createAuditLog({
        action: "LOGIN",
        userId: user.id,
        targetType: "session",
        targetId: session.id,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        });

  const accessToken = signAccessToken({
    userId: user.id,
    email: user.email,
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
    },
    session,
    accessToken,
    refreshToken,
  };
}

export async function refresh(input: RefreshInput) {
  let payload: { sessionId: string; userId: string };

  try {
    payload = verifyRefreshToken(input.refreshToken);
  } catch {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  const session = await prisma.session.findUnique({
    where: { id: payload.sessionId },
  });

  if (!session) {
    throw new Error("SESSION_NOT_FOUND");
  }

  if (session.revokedAt) {
    throw new Error("SESSION_REVOKED");
  }

  if (session.expiresAt < new Date()) {
    throw new Error("SESSION_EXPIRED");
  }

  const incomingHash = hashToken(input.refreshToken);

  if (incomingHash !== session.refreshTokenHash) {
    throw new Error("REFRESH_TOKEN_MISMATCH");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
  });

  if (!user || !user.isActive) {
    throw new Error("USER_NOT_ACTIVE");
  }

  const newRefreshToken = signRefreshToken({
    sessionId: session.id,
    userId: user.id,
  });

  const newRefreshTokenHash = hashToken(newRefreshToken);

  const newExpiresAt = new Date();
  newExpiresAt.setDate(newExpiresAt.getDate() + 7);

  await prisma.session.update({
    where: { id: session.id },
    data: {
      refreshTokenHash: newRefreshTokenHash,
      userAgent: input.userAgent ?? session.userAgent,
      ipAddress: input.ipAddress ?? session.ipAddress,
      expiresAt: newExpiresAt,
    },
  });

  const accessToken = signAccessToken({
    userId: user.id,
    email: user.email,
  });

  return {
    accessToken,
    refreshToken: newRefreshToken,
  };
}

export async function logout(input: LogoutInput) {
  let payload: { sessionId: string; userId: string };

  try {
    payload = verifyRefreshToken(input.refreshToken);
  } catch {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  await prisma.session.updateMany({
    where: {
      id: payload.sessionId,
      userId: payload.userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
  await createAuditLog({
        action: "LOGOUT",
        userId: payload.userId,
        targetType: "session",
        targetId: payload.sessionId,
        });

  return { success: true };
}

function cryptoRandomId() {
  return crypto.randomUUID();
}

export async function listSessions(userId: string) {
  return prisma.session.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      userAgent: true,
      ipAddress: true,
      revokedAt: true,
      expiresAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function revokeSession(sessionId: string, userId: string) {
  const session = await prisma.session.findFirst({
    where: {
      id: sessionId,
      userId,
    },
  });

  if (!session) {
    throw new Error("SESSION_NOT_FOUND");
  }

  if (session.revokedAt) {
    return session;
  }

  const updatedSession = await prisma.session.update({
    where: { id: session.id },
    data: {
      revokedAt: new Date(),
    },
  });

  await createAuditLog({
    action: "SESSION_REVOKED",
    userId,
    targetType: "session",
    targetId: session.id,
  });

  return updatedSession;
}