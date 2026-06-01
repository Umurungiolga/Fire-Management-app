import bcrypt from 'bcryptjs';
import { customAlphabet } from 'nanoid';
import { OtpPurpose, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { sendMail, emailLayout } from '../../lib/mailer';
import { signToken } from '../../lib/jwt';
import { env } from '../../config/env';
import { ApiError } from '../../utils/apiError';

const digits = customAlphabet('0123456789', env.OTP_LENGTH);

const PURPOSE_COPY: Record<OtpPurpose, { subject: string; intro: string }> = {
  VERIFY_EMAIL: {
    subject: 'Verify your Fireguard account',
    intro: 'Use this code to verify your email and activate your account.',
  },
  TWO_FACTOR: {
    subject: 'Your Fireguard login code',
    intro: 'Use this code to complete your sign-in.',
  },
  PASSWORD_RESET: {
    subject: 'Reset your Fireguard password',
    intro: 'Use this code to reset your password. If you didn’t request this, ignore this email.',
  },
};

/** ADMIN & COMPANY always require a second factor; CUSTOMER is opt-in. */
function requiresTwoFactor(user: { role: Role; twoFactorEnabled: boolean }): boolean {
  if (user.role === Role.ADMIN || user.role === Role.COMPANY) return true;
  return user.twoFactorEnabled;
}

/** Generate, persist (hashed), and email a one-time code for a given purpose. */
async function issueOtp(email: string, purpose: OtpPurpose, userId?: string) {
  const code = digits();
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + env.OTP_TTL_MINUTES * 60_000);

  // Invalidate any previous unconsumed codes of the same purpose.
  await prisma.otpToken.updateMany({
    where: { email, purpose, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  await prisma.otpToken.create({ data: { email, codeHash, purpose, expiresAt, userId } });

  const { subject, intro } = PURPOSE_COPY[purpose];
  const html = emailLayout(
    subject,
    `<p>${intro} It expires in <b>${env.OTP_TTL_MINUTES} minutes</b>.</p>
     <div style="margin:24px 0;text-align:center">
       <span style="display:inline-block;font-size:34px;font-weight:800;letter-spacing:10px;color:#fff;background:#0b0f17;border:1px solid #1f2733;border-radius:12px;padding:16px 24px">${code}</span>
     </div>`,
  );
  await sendMail({ to: email, subject, html, text: `Your Fireguard code is ${code} (expires in ${env.OTP_TTL_MINUTES} min).` });
}

/** Validate and consume a one-time code; throws on any failure. */
async function consumeOtp(email: string, code: string, purpose: OtpPurpose) {
  const token = await prisma.otpToken.findFirst({
    where: { email, purpose, consumedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  if (!token) throw ApiError.badRequest('No active code. Please request a new one.');
  if (token.expiresAt < new Date()) throw ApiError.badRequest('Code expired. Request a new one.');
  if (token.attempts >= 5) throw ApiError.badRequest('Too many attempts. Request a new code.');

  const ok = await bcrypt.compare(code, token.codeHash);
  if (!ok) {
    await prisma.otpToken.update({ where: { id: token.id }, data: { attempts: { increment: 1 } } });
    throw ApiError.badRequest('Incorrect code.');
  }
  await prisma.otpToken.update({ where: { id: token.id }, data: { consumedAt: new Date() } });
}

function tokenFor(user: { id: string; email: string; role: Role; companyId: string | null }) {
  return signToken({ sub: user.id, email: user.email, role: user.role, companyId: user.companyId });
}

// ---------------------------------------------------------------------------
// Public flows
// ---------------------------------------------------------------------------

interface RegisterInput {
  email: string;
  name: string;
  password: string;
  phone?: string;
  role: Role;
  companyName?: string;
}

/** Sign up. Creates the account (unverified) and emails a verification code. */
export async function register(input: RegisterInput) {
  const email = input.email.trim().toLowerCase();
  if (input.role === Role.ADMIN) throw ApiError.forbidden('Cannot self-register as admin');

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const passwordHash = await bcrypt.hash(input.password, 10);

  await prisma.$transaction(async (tx) => {
    let companyId: string | undefined;
    if (input.role === Role.COMPANY) {
      if (!input.companyName) throw ApiError.badRequest('companyName is required for company accounts');
      const company = await tx.company.create({
        data: { name: input.companyName, email, phone: input.phone },
      });
      companyId = company.id;
    }
    await tx.user.create({
      data: { email, name: input.name, phone: input.phone, role: input.role, companyId, passwordHash, emailVerified: false },
    });
  });

  await issueOtp(email, OtpPurpose.VERIFY_EMAIL);
  return { message: 'Account created. We emailed you a verification code.' };
}

/** Verify the account email so the user can sign in. */
export async function verifyEmail(email: string, code: string) {
  const e = email.trim().toLowerCase();
  await consumeOtp(e, code, OtpPurpose.VERIFY_EMAIL);
  await prisma.user.update({ where: { email: e }, data: { emailVerified: true } });
  return { message: 'Email verified. You can now sign in.' };
}

export async function resendVerification(email: string) {
  const e = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: e } });
  if (user && !user.emailVerified) await issueOtp(e, OtpPurpose.VERIFY_EMAIL, user.id);
  return { message: 'If the account exists and is unverified, a new code was sent.' };
}

/**
 * Step 1 of login: verify the password.
 * Returns a JWT directly when 2FA isn't required, otherwise emails an OTP and
 * signals that step 2 is needed.
 */
export async function login(email: string, password: string) {
  const e = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: e } });
  const invalid = ApiError.unauthorized('Invalid email or password');
  if (!user || !user.passwordHash || !user.isActive) throw invalid;

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw invalid;

  if (!user.emailVerified) {
    await issueOtp(e, OtpPurpose.VERIFY_EMAIL, user.id);
    throw new ApiError(403, 'Your email isn’t verified yet — we sent you a new code.', { reason: 'EMAIL_UNVERIFIED' });
  }

  if (requiresTwoFactor(user)) {
    await issueOtp(e, OtpPurpose.TWO_FACTOR, user.id);
    return { otpRequired: true, email: e };
  }

  return { token: tokenFor(user), user };
}

/** Step 2 of login (2FA): verify the OTP and issue the JWT. */
export async function verifyLoginOtp(email: string, code: string) {
  const e = email.trim().toLowerCase();
  await consumeOtp(e, code, OtpPurpose.TWO_FACTOR);
  const user = await prisma.user.findUnique({ where: { email: e } });
  if (!user || !user.isActive) throw ApiError.unauthorized();
  return { token: tokenFor(user), user };
}

export async function forgotPassword(email: string) {
  const e = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: e } });
  if (user && user.isActive) await issueOtp(e, OtpPurpose.PASSWORD_RESET, user.id);
  return { message: 'If an account exists for that email, a reset code has been sent.' };
}

export async function resetPassword(email: string, code: string, newPassword: string) {
  const e = email.trim().toLowerCase();
  await consumeOtp(e, code, OtpPurpose.PASSWORD_RESET);
  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { email: e }, data: { passwordHash } });
  return { message: 'Password updated. You can now sign in.' };
}

export async function me(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { company: true, customer: true },
  });
  if (!user) throw ApiError.notFound('User not found');
  const { passwordHash, ...safe } = user;
  return safe;
}
