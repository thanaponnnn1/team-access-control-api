import { Request, Response } from "express";
import * as authService from "../services/auth.service";
import { sanitizeSession } from "../utils/sanitize";
import {
  loginSchema,
  logoutSchema,
  refreshSchema,
  signupSchema,
} from "../validators/auth.validator";
import { prisma } from "../config/prisma";

export async function signup(req: Request, res: Response) {
  const parsed = signupSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Validation error",
      errors: parsed.error.flatten(),
    });
  }

  try {
    const result = await authService.signup(parsed.data);

    return res.status(201).json({
      message: "User registered successfully",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "EMAIL_ALREADY_EXISTS") {
      return res.status(409).json({ message: "Email already exists" });
    }

    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function login(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Validation error",
      errors: parsed.error.flatten(),
    });
  }

  try {
    const result = await authService.login({
      ...parsed.data,
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
    });

    return res.status(200).json({
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_CREDENTIALS") {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function refresh(req: Request, res: Response) {
  const parsed = refreshSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Validation error",
      errors: parsed.error.flatten(),
    });
  }

  try {
    const result = await authService.refresh({
      ...parsed.data,
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
    });

    return res.status(200).json({
      message: "Token refreshed successfully",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      const knownErrors = [
        "INVALID_REFRESH_TOKEN",
        "SESSION_NOT_FOUND",
        "SESSION_REVOKED",
        "SESSION_EXPIRED",
        "REFRESH_TOKEN_MISMATCH",
        "USER_NOT_ACTIVE",
      ];

      if (knownErrors.includes(error.message)) {
        return res.status(401).json({ message: "Invalid refresh session" });
      }
    }

    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function me(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    select: {
      id: true,
      memberships: true,
      email: true,
      fullName: true,
      isActive: true,
      createdAt: true,
    },
  });

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  return res.status(200).json({
    data: user,
  });
}

export async function logout(req: Request, res: Response) {
  const parsed = logoutSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Validation error",
      errors: parsed.error.flatten(),
    });
  }

  try {
    const result = await authService.logout(parsed.data);

    return res.status(200).json({
      message: "Logout successful",
      data: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_REFRESH_TOKEN") {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function listSessions(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const sessions = await authService.listSessions(req.user.userId);

    return res.status(200).json({
      data: sessions.map(sanitizeSession),
    });
  } catch {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

export async function revokeSession(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const { sessionId } = req.params as { sessionId: string };

    const session = await authService.revokeSession(sessionId, req.user.userId);

    return res.status(200).json({
      message: "Session revoked successfully",
      data: sanitizeSession(session),
    });
  } catch (error) {
    if (error instanceof Error && error.message === "SESSION_NOT_FOUND") {
      return res.status(404).json({ message: "Session not found" });
    }

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}