import { Request, Response } from "express";
import { acceptInvitationSchema } from "../validators/invitation.validator";
import * as invitationService from "../services/invitation.service";
import { sanitizeInvitation, sanitizeMembership } from "../utils/sanitize";

export async function acceptInvitation(req: Request, res: Response) {
  const parsed = acceptInvitationSchema.safeParse(req.body);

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
    const result = await invitationService.acceptInvitation({
      inviteToken: parsed.data.inviteToken,
      userId: req.user.userId,
    });

return res.status(200).json({
  message: "Invitation accepted successfully",
  data: {
    membership: sanitizeMembership(result.membership),
    invitation: sanitizeInvitation(result.invitation),
  },
});
  } catch (error) {
    if (error instanceof Error) {
      switch (error.message) {
        case "INVITATION_NOT_FOUND":
          return res.status(404).json({ message: "Invitation not found" });
        case "INVITATION_NOT_PENDING":
          return res.status(400).json({ message: "Invitation is not pending" });
        case "INVITATION_REVOKED":
          return res.status(400).json({ message: "Invitation has been revoked" });
        case "INVITATION_EXPIRED":
          return res.status(400).json({ message: "Invitation has expired" });
        case "USER_NOT_FOUND":
          return res.status(404).json({ message: "User not found" });
        case "INVITATION_EMAIL_MISMATCH":
          return res.status(403).json({
            message: "This invitation does not belong to the current user",
          });
        case "USER_ALREADY_MEMBER":
          return res.status(409).json({
            message: "User is already a member of this organization",
          });
      }
    }

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

