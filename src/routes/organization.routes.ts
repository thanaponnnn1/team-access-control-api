import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware";
import { requirePermission } from "../middlewares/permission.middleware";
import * as organizationController from "../controllers/organization.controller";
import * as auditLogController from "../controllers/audit-log.controller";

const router = Router();

/**
 * @openapi
 * /organizations/{organizationId}/members:
 *   get:
 *     summary: List organization members
 *     tags:
 *       - Organizations
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Members fetched successfully
 *       403:
 *         description: Forbidden
 */
router.get(
  "/:organizationId/members",
  requireAuth,
  requirePermission("users.read"),
  organizationController.listMembers
);

/**
 * @openapi
 * /organizations/{organizationId}/invitations:
 *   post:
 *     summary: Create an invitation for an organization
 *     tags:
 *       - Invitations
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateInvitationRequest'
 *     responses:
 *       201:
 *         description: Invitation created successfully
 *       409:
 *         description: Duplicate invitation or user already member
 */
router.post(
  "/:organizationId/invitations",
  requireAuth,
  requirePermission("users.invite"),
  organizationController.createInvitation
);

/**
 * @openapi
 * /organizations/{organizationId}/members/{memberId}/role:
 *   patch:
 *     summary: Change a member role inside an organization
 *     tags:
 *       - Organizations
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: path
 *         name: memberId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ChangeMemberRoleRequest'
 *     responses:
 *       200:
 *         description: Member role updated successfully
 *       400:
 *         description: Invalid role change
 */
router.patch(
  "/:organizationId/members/:memberId/role",
  requireAuth,
  requirePermission("roles.manage"),
  organizationController.changeMemberRole
);

/**
 * @openapi
 * /organizations/{organizationId}/audit-logs:
 *   get:
 *     summary: List organization audit logs
 *     tags:
 *       - Audit Logs
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Audit logs fetched successfully
 */
router.get(
  "/:organizationId/audit-logs",
  requireAuth,
  requirePermission("users.read"),
  auditLogController.listAuditLogs
);

export default router;