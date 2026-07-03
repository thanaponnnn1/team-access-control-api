import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware";
import * as invitationController from "../controllers/invitation.controller";

const router = Router();

/**
 * @openapi
 * /invitations/accept:
 *   post:
 *     summary: Accept an invitation using an invite token
 *     tags:
 *       - Invitations
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AcceptInvitationRequest'
 *     responses:
 *       200:
 *         description: Invitation accepted successfully
 *       403:
 *         description: Invitation does not belong to current user
 *       404:
 *         description: Invitation not found
 */
router.post("/accept", requireAuth, invitationController.acceptInvitation);

export default router;