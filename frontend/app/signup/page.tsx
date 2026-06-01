'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Flame, Mail, User, Building2, KeyRound, ArrowLeft } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { PasswordInput } from '@/components/password-input';

type Role = 'CUSTOMER' | 'COMPANY';
type Step = 'form' | 'verify';

export default function SignupPage() {
  const [step, setStep] = useState<Step>('form');
  const [role, setRole] = useState<Role>('CUSTOMER');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', companyName: '' });
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const router = useRouter();

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api('/auth/register', { method: 'POST', body: { ...form, role }, auth: false });
      setInfo(`We emailed a verification code to ${form.email}.`);
      setStep('verify');
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setLoading(false);
    }
  }

  async function submitVerify(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api('/auth/verify-email', { method: 'POST', body: { email: form.email, code }, auth: false });
      router.push('/login?verified=1');
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-6 py-10">
      <div className="w-full max-w-md animate-fade-up">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 text-xl font-extrabold">
          <Flame className="text-flame-500" /> Fireguard
        </Link>

        <div className="card p-8">
          <h1 className="text-2xl font-bold">{step === 'form' ? 'Create your account' : 'Verify your email'}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {step === 'form' ? 'Start managing fire safety in minutes.' : 'Enter the code we just sent you.'}
          </p>

          {error && <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">{error}</div>}
          {info && step === 'verify' && <div className="mt-4 rounded-xl border border-flame-500/30 bg-flame-500/10 px-4 py-2.5 text-sm text-flame-300">{info}</div>}

          {step === 'form' ? (
            <form onSubmit={submitForm} className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {(['CUSTOMER', 'COMPANY'] as Role[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                      role === r ? 'border-flame-500 bg-flame-500/15 text-flame-300' : 'border-ink-600 bg-ink-700 text-slate-400'
                    }`}
                  >
                    {r === 'CUSTOMER' ? 'I own extinguishers' : 'I’m a provider'}
                  </button>
                ))}
              </div>

              {role === 'COMPANY' && (
                <div>
                  <label className="label">Company name</label>
                  <div className="relative">
                    <Building2 size={16} className="absolute left-3.5 top-3.5 text-slate-500" />
                    <input required value={form.companyName} onChange={set('companyName')} placeholder="Acme Fire Protection" className="input pl-10" />
                  </div>
                </div>
              )}

              <div>
                <label className="label">Full name</label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-3.5 text-slate-500" />
                  <input required value={form.name} onChange={set('name')} placeholder="Olga Umurungi" className="input pl-10" />
                </div>
              </div>
              <div>
                <label className="label">Email</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-3.5 text-slate-500" />
                  <input type="email" required value={form.email} onChange={set('email')} placeholder="you@company.com" className="input pl-10" />
                </div>
              </div>
              <div>
                <label className="label">Password</label>
                <PasswordInput required minLength={8} value={form.password} onChange={set('password')} placeholder="At least 8 characters" />
              </div>
              <button disabled={loading} className="btn-primary w-full">{loading ? 'Creating…' : 'Create account'}</button>
            </form>
          ) : (
            <form onSubmit={submitVerify} className="mt-6 space-y-4">
              <div>
                <label className="label">Verification code</label>
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3.5 top-3.5 text-slate-500" />
                  <input inputMode="numeric" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" className="input pl-10 tracking-[0.5em]" />
                </div>
              </div>
              <button disabled={loading} className="btn-primary w-full">{loading ? 'Verifying…' : 'Verify & continue'}</button>
              <button type="button" onClick={() => { setStep('form'); setError(''); }} className="flex w-full items-center justify-center gap-1 text-sm text-slate-400 hover:text-slate-200">
                <ArrowLeft size={14} /> Back
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-slate-400">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-flame-400 hover:underline">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
