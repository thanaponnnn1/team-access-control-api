import { Router } from "express";
import * as authController from "../controllers/auth.controller";
import { requireAuth } from "../middlewares/auth.middleware";
import { authRateLimiter } from "../middlewares/rate-limit.middleware";

const router = Router();

/**
 * @openapi
 * /auth/signup:
 *   post:
 *     summary: Register a new user and create a default organization
 *     tags:
 *       - Auth
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SignupRequest'
 *     responses:
 *       201:
 *         description: Signup successful
 *       400:
 *         description: Validation error
 */
router.post("/signup", authRateLimiter, authController.signup);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Login and receive access/refresh tokens
 *     tags:
 *       - Auth
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials
 */
router.post("/login", authRateLimiter, authController.login);

/**
 * @openapi
 * /auth/refresh:
 *   post:
 *     summary: Rotate refresh token and return a new token pair
 *     tags:
 *       - Auth
 *     responses:
 *       200:
 *         description: Refresh successful
 *       401:
 *         description: Invalid refresh token
 */
router.post("/refresh", authRateLimiter, authController.refresh);

/**
 * @openapi
 * /auth/me:
 *   get:
 *     summary: Get current authenticated user
 *     tags:
 *       - Auth
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user info
 *       401:
 *         description: Unauthorized
 */
router.get("/me", requireAuth, authController.me);

/**
 * @openapi
 * /auth/sessions:
 *   get:
 *     summary: List current user's sessions
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Session list
 *       401:
 *         description: Unauthorized
 */
router.get("/sessions", requireAuth, authController.listSessions);

/**
 * @openapi
 * /auth/sessions/{sessionId}/revoke:
 *   post:
 *     summary: Revoke one of the current user's sessions
 *     tags:
 *       - Sessions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Session revoked successfully
 *       404:
 *         description: Session not found
 */
router.post("/sessions/:sessionId/revoke", requireAuth, authController.revokeSession);

export default router;