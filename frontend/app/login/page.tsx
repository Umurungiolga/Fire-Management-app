'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Flame, Mail, KeyRound, ArrowLeft, ShieldCheck } from 'lucide-react';
import { api, ApiError, setToken } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { PasswordInput } from '@/components/password-input';

type Step = 'credentials' | 'twofa' | 'verify-email';

export default function LoginPage() {
  const [step, setStep] = useState<Step>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const router = useRouter();
  const { refresh } = useAuth();

  async function finish(token: string) {
    setToken(token);
    await refresh();
    router.push('/dashboard');
  }

  async function submitCredentials(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await api<{ token?: string; otpRequired?: boolean }>('/auth/login', {
        method: 'POST',
        body: { email, password },
        auth: false,
      });
      if (res.token) return finish(res.token);
      if (res.otpRequired) {
        setInfo(`We emailed a 6-digit code to ${email}.`);
        setStep('twofa');
      }
    } catch (err) {
      const e = err as ApiError;
      if (e.status === 403) {
        // Email not verified — a code was just sent.
        setInfo('Your email isn’t verified. We sent a code — enter it to activate your account.');
        setStep('verify-email');
      } else {
        setError(e.message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function submitTwoFa(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token } = await api<{ token: string }>('/auth/login/verify-otp', {
        method: 'POST',
        body: { email, code },
        auth: false,
      });
      await finish(token);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setLoading(false);
    }
  }

  async function submitVerifyEmail(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api('/auth/verify-email', { method: 'POST', body: { email, code }, auth: false });
      setInfo('Email verified! Sign in to continue.');
      setCode('');
      setStep('credentials');
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="w-full max-w-md animate-fade-up">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 text-xl font-extrabold">
          <Flame className="text-flame-500" /> Fireguard
        </Link>

        <div className="card p-8">
          <h1 className="text-2xl font-bold">
            {step === 'credentials' && 'Welcome back'}
            {step === 'twofa' && 'Two-factor verification'}
            {step === 'verify-email' && 'Verify your email'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {step === 'credentials' && 'Sign in to your Fireguard account.'}
            {step === 'twofa' && (
              <span className="inline-flex items-center gap-1">
                <ShieldCheck size={14} className="text-flame-400" /> Extra security for your account.
              </span>
            )}
            {step === 'verify-email' && 'Enter the code we emailed you.'}
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
              {error}
            </div>
          )}
          {info && (
            <div className="mt-4 rounded-xl border border-flame-500/30 bg-flame-500/10 px-4 py-2.5 text-sm text-flame-300">
              {info}
            </div>
          )}

          {step === 'credentials' && (
            <form onSubmit={submitCredentials} className="mt-6 space-y-4">
              <div>
                <label className="label">Email</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-3.5 text-slate-500" />
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="input pl-10" />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label className="label">Password</label>
                  <Link href="/forgot-password" className="mb-1.5 text-xs text-flame-400 hover:underline">Forgot?</Link>
                </div>
                <PasswordInput required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
              </div>
              <button disabled={loading} className="btn-primary w-full">{loading ? 'Signing in…' : 'Sign in'}</button>
            </form>
          )}

          {(step === 'twofa' || step === 'verify-email') && (
            <form onSubmit={step === 'twofa' ? submitTwoFa : submitVerifyEmail} className="mt-6 space-y-4">
              <div>
                <label className="label">{step === 'twofa' ? 'Authentication code' : 'Verification code'}</label>
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3.5 top-3.5 text-slate-500" />
                  <input inputMode="numeric" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" className="input pl-10 tracking-[0.5em]" />
                </div>
              </div>
              <button disabled={loading} className="btn-primary w-full">
                {loading ? 'Verifying…' : step === 'twofa' ? 'Verify & sign in' : 'Verify email'}
              </button>
              <button type="button" onClick={() => { setStep('credentials'); setError(''); setInfo(''); setCode(''); }} className="flex w-full items-center justify-center gap-1 text-sm text-slate-400 hover:text-slate-200">
                <ArrowLeft size={14} /> Back
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-slate-400">
          New here?{' '}
          <Link href="/signup" className="font-semibold text-flame-400 hover:underline">Create an account</Link>
        </p>
      </div>
    </main>
  );
}
