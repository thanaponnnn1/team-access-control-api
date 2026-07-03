import { Request, Response } from "express";
import * as organizationService from "../services/organization.service";
import { sanitizeInvitation, sanitizeMembership } from "../utils/sanitize";
import {
  changeMemberRoleSchema,
  createInvitationSchema,
} from "../validators/organization.validator";

export async function listMembers(req: Request, res: Response) {
  try {
    const { organizationId } = req.params as { organizationId: string };

    const members = await organizationService.listMembers(organizationId);

    return res.status(200).json({
      data: members,
    });
  } catch {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

export async function createInvitation(req: Request, res: Response) {
  const parsed = createInvitationSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Validation error",
      errors: parsed.error.flatten(),
    });
  }

  if (!req.user) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }

  try {
    const { organizationId } = req.params as { organizationId: string };

    const result = await organizationService.createInvitation({
      organizationId,
      invitedByUserId: req.user.userId,
      ...parsed.data,
    });

return res.status(201).json({
  message: "Invitation created successfully",
  data: {
    invitation: sanitizeInvitation(result.invitation),
    inviteToken: result.inviteToken,
  },
});
  } catch (error) {
    if (error instanceof Error) {
      switch (error.message) {
        case "ORGANIZATION_NOT_FOUND":
          return res.status(404).json({ message: "Organization not found" });
        case "ROLE_NOT_FOUND":
          return res.status(404).json({ message: "Role not found" });
        case "USER_ALREADY_MEMBER":
          return res.status(409).json({ message: "User is already a member" });
        case "PENDING_INVITATION_ALREADY_EXISTS":
          return res
            .status(409)
            .json({ message: "Pending invitation already exists" });
      }
    }

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

export async function changeMemberRole(req: Request, res: Response) {
  const parsed = changeMemberRoleSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Validation error",
      errors: parsed.error.flatten(),
    });
  }

  if (!req.user) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }

  try {
    const { organizationId, memberId } = req.params as { organizationId: string; memberId: string };

    const updatedMembership = await organizationService.changeMemberRole({
      organizationId,
      memberId,
      roleName: parsed.data.roleName,
      actorUserId: req.user.userId,
    });

    return res.status(200).json({
      message: "Member role updated successfully",
      data: sanitizeMembership(updatedMembership),
    });
  } catch (error) {
    if (error instanceof Error) {
      switch (error.message) {
        case "MEMBERSHIP_NOT_FOUND":
          return res.status(404).json({ message: "Membership not found" });
        case "MEMBERSHIP_ORGANIZATION_MISMATCH":
          return res.status(400).json({
            message: "Membership does not belong to this organization",
          });
        case "ROLE_NOT_FOUND":
          return res.status(404).json({ message: "Role not found" });
        case "CANNOT_CHANGE_OWN_ROLE":
          return res.status(400).json({
            message: "You cannot change your own role",
          });
        case "CANNOT_REMOVE_LAST_OWNER":
          return res.status(400).json({
            message: "Cannot remove the last owner",
          });
      }
    }

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}