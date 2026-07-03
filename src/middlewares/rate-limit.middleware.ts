import rateLimit from "express-rate-limit";

export const authRateLimiter = rateLimit({
  windowMs: 35 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many authentication attempts. Please try again later.",
  },
});