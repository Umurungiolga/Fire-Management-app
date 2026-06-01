import { Request, Response } from 'express';
import * as service from './auth.service';

export async function register(req: Request, res: Response) {
  const result = await service.register(req.body);
  res.status(201).json({ success: true, ...result });
}

export async function verifyEmail(req: Request, res: Response) {
  const result = await service.verifyEmail(req.body.email, req.body.code);
  res.json({ success: true, ...result });
}

export async function resendVerification(req: Request, res: Response) {
  const result = await service.resendVerification(req.body.email);
  res.json({ success: true, ...result });
}

export async function login(req: Request, res: Response) {
  const result = await service.login(req.body.email, req.body.password);
  res.json({ success: true, ...result });
}

export async function verifyLoginOtp(req: Request, res: Response) {
  const result = await service.verifyLoginOtp(req.body.email, req.body.code);
  res.json({ success: true, ...result });
}

export async function forgotPassword(req: Request, res: Response) {
  const result = await service.forgotPassword(req.body.email);
  res.json({ success: true, ...result });
}

export async function resetPassword(req: Request, res: Response) {
  const result = await service.resetPassword(req.body.email, req.body.code, req.body.newPassword);
  res.json({ success: true, ...result });
}

export async function me(req: Request, res: Response) {
  const user = await service.me(req.user!.sub);
  res.json({ success: true, user });
}
