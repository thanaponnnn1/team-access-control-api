import { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma";

async function resolveMembership(userId: string, organizationId: string) {
  return prisma.membership.findUnique({
    where: {
      userId_organizationId: {
        userId,
        organizationId,
      },
    },
    include: {
      role: {
        include: {
          rolePermissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  });
}

export function requirePermission(permissionKey: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const organizationId = req.params.organizationId as string;

      if (!organizationId) {
        return res.status(400).json({
          message: "organizationId param is required",
        });
      }

      const membership = await resolveMembership(req.user.userId, organizationId);

      if (!membership) {
        return res.status(403).json({
          message: "You are not a member of this organization",
        });
      }

      if (membership.status !== "ACTIVE") {
        return res.status(403).json({
          message: "Membership is not active",
        });
      }

      const permissions = membership.role.rolePermissions.map(
        (rp) => rp.permission.key
      );

      if (!permissions.includes(permissionKey)) {
        return res.status(403).json({
          message: "Forbidden",
          requiredPermission: permissionKey,
        });
      }

      req.membership = {
        id: membership.id,
        organizationId: membership.organizationId,
        roleId: membership.roleId,
        roleName: membership.role.name,
        permissions,
      };

      next();
    } catch (error) {
      console.error("Permission guard error:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  };
}

export function requireAnyPermission(permissionKeys: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const organizationId = req.params.organizationId as string;

      if (!organizationId) {
        return res.status(400).json({
          message: "organizationId param is required",
        });
      }

      const membership = await resolveMembership(req.user.userId, organizationId);

      if (!membership) {
        return res.status(403).json({
          message: "You are not a member of this organization",
        });
      }

      if (membership.status !== "ACTIVE") {
        return res.status(403).json({
          message: "Membership is not active",
        });
      }

      const permissions = membership.role.rolePermissions.map(
        (rp) => rp.permission.key
      );

      const hasAnyPermission = permissionKeys.some((key) =>
        permissions.includes(key)
      );

      if (!hasAnyPermission) {
        return res.status(403).json({
          message: "Forbidden",
          requiredAnyOf: permissionKeys,
        });
      }

      req.membership = {
        id: membership.id,
        organizationId: membership.organizationId,
        roleId: membership.roleId,
        roleName: membership.role.name,
        permissions,
      };

      next();
    } catch (error) {
      console.error("Permission guard error:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  };
}