import { z } from "zod";

export const createInvitationSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  roleName: z.enum(["owner", "admin", "member", "viewer"]).optional(),
  expiresInDays: z.number().int().min(1, "Expiration time must be a positive integer").max(30, "Expiration time must be between 1 and 30 days").optional(),
}).transform((data) => ({
  ...data,
  roleName: data.roleName ?? "member",
}));

export const changeMemberRoleSchema = z.object({
  roleName: z.enum(["owner", "admin", "member", "viewer"]).describe("The new role for the member"),
});