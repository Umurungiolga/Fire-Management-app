'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart, Bar, ResponsiveContainer, XAxis, Tooltip, Cell,
} from 'recharts';
import { FireExtinguisher, ShieldCheck, AlertTriangle, XCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, Spinner, StatusBadge } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/utils';

interface Stats {
  totals: { total: number; active: number; expiringSoon: number; expired: number };
  byType: { type: string; count: number }[];
  upcoming: { id: string; serialNumber: string; type: string; status: any; expiryDate: string; customer: { name: string } }[];
}

const KPIS = [
  { key: 'total', label: 'Total fleet', icon: FireExtinguisher, color: 'text-flame-400' },
  { key: 'active', label: 'Active', icon: ShieldCheck, color: 'text-emerald-400' },
  { key: 'expiringSoon', label: 'Expiring soon', icon: AlertTriangle, color: 'text-amber-400' },
  { key: 'expired', label: 'Expired', icon: XCircle, color: 'text-red-400' },
] as const;

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api<{ data: Stats }>('/dashboard/stats').then((r) => setStats(r.data)).catch(() => {});
  }, []);

  if (!stats) return <Spinner />;

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold">Welcome back, {user?.name.split(' ')[0]} 👋</h1>
        <p className="text-sm text-slate-400">Here’s your fire-safety overview.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {KPIS.map((k) => (
          <Card key={k.key} className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">{k.label}</p>
              <p className="mt-1 text-3xl font-extrabold">{(stats.totals as any)[k.key]}</p>
            </div>
            <k.icon className={k.color} size={28} />
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 font-bold">Fleet by type</h2>
          {stats.byType.length === 0 ? (
            <p className="text-sm text-slate-500">No data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.byType}>
                <XAxis dataKey="type" tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={(t) => t.replace('_', ' ')} />
                <Tooltip
                  cursor={{ fill: 'rgba(249,115,22,0.08)' }}
                  contentStyle={{ background: '#11161f', border: '1px solid #1f2733', borderRadius: 12 }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {stats.byType.map((_, i) => (
                    <Cell key={i} fill="#f97316" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card className="lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Needs attention</h2>
            <Link href="/extinguishers" className="text-sm text-flame-400 hover:underline">View all</Link>
          </div>
          {stats.upcoming.length === 0 ? (
            <p className="text-sm text-slate-500">All clear — nothing expiring soon. 🎉</p>
          ) : (
            <div className="space-y-2">
              {stats.upcoming.map((e) => (
                <div key={e.id} className="flex items-center justify-between rounded-xl border border-ink-600 bg-ink-900 px-4 py-3">
                  <div>
                    <p className="font-semibold">{e.serialNumber}</p>
                    <p className="text-xs text-slate-500">
                      {e.customer?.name} · expires {formatDate(e.expiryDate)}
                    </p>
                  </div>
                  <StatusBadge status={e.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
