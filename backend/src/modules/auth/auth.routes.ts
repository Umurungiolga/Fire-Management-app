import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../../utils/asyncHandler';
import { validate } from '../../middleware/validate';
import { authenticate } from '../../middleware/auth';
import * as controller from './auth.controller';
import {
  registerSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  loginSchema,
  verifyLoginOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from './auth.schema';

const router = Router();

// Throttle credential/OTP endpoints to deter brute force.
const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { message: 'Too many requests, slow down.' } },
});

// Registration & verification
router.post('/register', sensitiveLimiter, validate(registerSchema), asyncHandler(controller.register));
router.post('/verify-email', sensitiveLimiter, validate(verifyEmailSchema), asyncHandler(controller.verifyEmail));
router.post('/resend-verification', sensitiveLimiter, validate(resendVerificationSchema), asyncHandler(controller.resendVerification));

// Login (password → optional 2FA)
router.post('/login', sensitiveLimiter, validate(loginSchema), asyncHandler(controller.login));
router.post('/login/verify-otp', sensitiveLimiter, validate(verifyLoginOtpSchema), asyncHandler(controller.verifyLoginOtp));

// Password reset
router.post('/forgot-password', sensitiveLimiter, validate(forgotPasswordSchema), asyncHandler(controller.forgotPassword));
router.post('/reset-password', sensitiveLimiter, validate(resetPasswordSchema), asyncHandler(controller.resetPassword));

// Session
router.get('/me', authenticate, asyncHandler(controller.me));

export default router;
