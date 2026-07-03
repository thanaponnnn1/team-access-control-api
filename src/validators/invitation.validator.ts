import { z } from "zod";

export const acceptInvitationSchema = z.object({
  inviteToken: z.string().trim().min(20, "Invalid invitation token").max(256, "Invitation token is too long"),
});