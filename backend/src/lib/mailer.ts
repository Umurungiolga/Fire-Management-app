import nodemailer from 'nodemailer';
import { env } from '../config/env';

/**
 * SMTP transport. In dev this points at Mailhog (localhost:1025) so OTP emails
 * are caught and viewable at http://localhost:8025 without sending real mail.
 */
export const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_SECURE,
  auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
});

interface SendMailArgs {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendMail({ to, subject, html, text }: SendMailArgs): Promise<void> {
  try {
    await transporter.sendMail({ from: env.MAIL_FROM, to, subject, html, text });
  } catch (err) {
    // Never let a mail failure crash a request flow; log and move on.
    // eslint-disable-next-line no-console
    console.error(`✉️  Failed to send mail to ${to}:`, (err as Error).message);
  }
}

/** Branded HTML wrapper for all transactional emails. */
export function emailLayout(title: string, bodyHtml: string): string {
  return `
  <div style="background:#0b0f17;padding:32px;font-family:Inter,Segoe UI,Arial,sans-serif">
    <div style="max-width:520px;margin:0 auto;background:#11161f;border:1px solid #1f2733;border-radius:16px;overflow:hidden">
      <div style="background:linear-gradient(135deg,#f97316,#dc2626);padding:24px 32px">
        <span style="font-size:20px;font-weight:700;color:#fff;letter-spacing:.5px">🔥 Fireguard</span>
      </div>
      <div style="padding:32px;color:#cbd5e1;line-height:1.6">
        <h1 style="color:#fff;font-size:20px;margin:0 0 16px">${title}</h1>
        ${bodyHtml}
      </div>
      <div style="padding:20px 32px;border-top:1px solid #1f2733;color:#64748b;font-size:12px">
        Fireguard — Fire Extinguisher Management. This is an automated message.
      </div>
    </div>
  </div>`;
}

export function otpEmail(code: string, ttlMinutes: number) {
  return {
    subject: `Your Fireguard code: ${code}`,
    html: emailLayout(
      'Your one-time code',
      `<p>Use the code below to sign in. It expires in <b>${ttlMinutes} minutes</b>.</p>
       <div style="margin:24px 0;text-align:center">
         <span style="display:inline-block;font-size:34px;font-weight:800;letter-spacing:10px;color:#fff;background:#0b0f17;border:1px solid #1f2733;border-radius:12px;padding:16px 24px">${code}</span>
       </div>
       <p style="color:#64748b;font-size:13px">If you didn't request this, you can safely ignore it.</p>`,
    ),
    text: `Your Fireguard code is ${code}. It expires in ${ttlMinutes} minutes.`,
  };
}
