import { z } from 'zod';
import { Role } from '@prisma/client';

const password = z.string().min(8, 'Password must be at least 8 characters');
const code = z.string().min(4).max(8);

export const registerSchema = z.object({
  body: z.object({
    email: z.string().email(),
    name: z.string().min(2),
    password,
    phone: z.string().optional(),
    role: z.enum([Role.COMPANY, Role.CUSTOMER]).default(Role.CUSTOMER),
    companyName: z.string().optional(),
  }),
});

export const verifyEmailSchema = z.object({
  body: z.object({ email: z.string().email(), code }),
});

export const resendVerificationSchema = z.object({
  body: z.object({ email: z.string().email() }),
});

export const loginSchema = z.object({
  body: z.object({ email: z.string().email(), password: z.string().min(1) }),
});

export const verifyLoginOtpSchema = z.object({
  body: z.object({ email: z.string().email(), code }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({ email: z.string().email() }),
});

export const resetPasswordSchema = z.object({
  body: z.object({ email: z.string().email(), code, newPassword: password }),
});
