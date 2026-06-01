'use client';

import Link from 'next/link';
import { Flame, ShieldCheck, BellRing, BarChart3, ArrowRight } from 'lucide-react';

const features = [
  { icon: ShieldCheck, title: 'Full lifecycle tracking', desc: 'Every extinguisher — serial, type, capacity, location, and expiry — in one fleet view.' },
  { icon: BellRing, title: 'Automatic expiry alerts', desc: 'Customers and companies are notified by email and in-app before and when units expire.' },
  { icon: BarChart3, title: 'Live analytics', desc: 'Fleet health, upcoming expiries, and KPIs at a glance for compliance & ops.' },
];

export default function Landing() {
  return (
    <main className="mx-auto max-w-6xl px-6">
      <header className="flex items-center justify-between py-6">
        <div className="flex items-center gap-2 text-lg font-extrabold">
          <Flame className="text-flame-500" /> Fireguard
        </div>
        <Link href="/login" className="btn-ghost">Sign in</Link>
      </header>

      <section className="grid items-center gap-12 py-16 md:grid-cols-2">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-ink-600 bg-ink-800 px-3 py-1 text-xs text-flame-400">
            <Flame size={14} /> Never miss an expiry again
          </span>
          <h1 className="mt-5 text-5xl font-extrabold leading-tight tracking-tight">
            Fire safety,
            <span className="bg-gradient-to-r from-flame-400 to-red-500 bg-clip-text text-transparent"> fully managed.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-slate-400">
            The platform that connects fire-protection companies with their customers —
            tracking every extinguisher and sounding the alarm the moment one expires.
          </p>
          <div className="mt-8 flex gap-3">
            <Link href="/signup" className="btn-primary">
              Get started <ArrowRight size={16} />
            </Link>
            <a href="#features" className="btn-ghost">Learn more</a>
          </div>
        </div>

        <div className="card relative animate-fade-up p-8">
          <div className="absolute -right-6 -top-6 grid h-16 w-16 place-items-center rounded-2xl bg-flame-500 shadow-glow">
            <Flame className="text-white" />
          </div>
          <p className="text-sm text-slate-400">Fleet status</p>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            {[
              { n: '128', l: 'Active', c: 'text-emerald-300' },
              { n: '14', l: 'Expiring', c: 'text-amber-300' },
              { n: '3', l: 'Expired', c: 'text-red-300' },
            ].map((s) => (
              <div key={s.l} className="rounded-xl border border-ink-600 bg-ink-900 py-4">
                <div className={`text-3xl font-extrabold ${s.c}`}>{s.n}</div>
                <div className="text-xs text-slate-500">{s.l}</div>
              </div>
            ))}
          </div>
          <div className="mt-5 space-y-2">
            {['EXT-A102 expired — contact authority', 'EXT-A101 expires in 20 days'].map((t) => (
              <div key={t} className="flex items-center gap-2 rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-slate-300">
                <BellRing size={14} className="text-flame-400" /> {t}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="grid gap-5 py-12 md:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="card p-6">
            <f.icon className="text-flame-500" />
            <h3 className="mt-3 font-bold">{f.title}</h3>
            <p className="mt-1 text-sm text-slate-400">{f.desc}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-ink-600 py-8 text-center text-sm text-slate-500">
        🔥 Fireguard — Fire Extinguisher Management System
      </footer>
    </main>
  );
}
