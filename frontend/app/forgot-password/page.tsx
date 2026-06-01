'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Flame, Mail, KeyRound, ArrowLeft } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { PasswordInput } from '@/components/password-input';

type Step = 'request' | 'reset';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const router = useRouter();

  async function requestCode(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api('/auth/forgot-password', { method: 'POST', body: { email }, auth: false });
      setInfo('If that account exists, a reset code has been emailed.');
      setStep('reset');
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setLoading(false);
    }
  }

  async function reset(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api('/auth/reset-password', { method: 'POST', body: { email, code, newPassword }, auth: false });
      router.push('/login?reset=1');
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
          <h1 className="text-2xl font-bold">Reset your password</h1>
          <p className="mt-1 text-sm text-slate-400">
            {step === 'request' ? 'We’ll email you a code to reset it.' : 'Enter the code and your new password.'}
          </p>

          {error && <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">{error}</div>}
          {info && step === 'reset' && <div className="mt-4 rounded-xl border border-flame-500/30 bg-flame-500/10 px-4 py-2.5 text-sm text-flame-300">{info}</div>}

          {step === 'request' ? (
            <form onSubmit={requestCode} className="mt-6 space-y-4">
              <div>
                <label className="label">Email</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-3.5 text-slate-500" />
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="input pl-10" />
                </div>
              </div>
              <button disabled={loading} className="btn-primary w-full">{loading ? 'Sending…' : 'Send reset code'}</button>
            </form>
          ) : (
            <form onSubmit={reset} className="mt-6 space-y-4">
              <div>
                <label className="label">Reset code</label>
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3.5 top-3.5 text-slate-500" />
                  <input inputMode="numeric" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" className="input pl-10 tracking-[0.5em]" />
                </div>
              </div>
              <div>
                <label className="label">New password</label>
                <PasswordInput required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 8 characters" />
              </div>
              <button disabled={loading} className="btn-primary w-full">{loading ? 'Updating…' : 'Update password'}</button>
              <button type="button" onClick={() => { setStep('request'); setError(''); }} className="flex w-full items-center justify-center gap-1 text-sm text-slate-400 hover:text-slate-200">
                <ArrowLeft size={14} /> Use a different email
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-slate-400">
          Remembered it?{' '}
          <Link href="/login" className="font-semibold text-flame-400 hover:underline">Back to sign in</Link>
        </p>
      </div>
    </main>
  );
}
