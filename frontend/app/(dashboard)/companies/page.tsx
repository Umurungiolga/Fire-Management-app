'use client';

import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, Spinner, EmptyState } from '@/components/ui';

interface Company {
  id: string;
  name: string;
  email: string;
  phone?: string;
  licenseNumber?: string;
  _count: { customers: number; extinguishers: number; orders: number };
}

export default function CompaniesPage() {
  const [items, setItems] = useState<Company[] | null>(null);

  useEffect(() => {
    api<{ data: Company[] }>('/companies').then((r) => setItems(r.data)).catch(() => setItems([]));
  }, []);

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold">Companies</h1>
        <p className="text-sm text-slate-400">Fire-protection providers on the platform.</p>
      </div>

      {!items ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState title="No companies" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <Card key={c.id}>
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-flame-500/15 text-flame-400">
                  <Building2 size={20} />
                </div>
                <div>
                  <p className="font-bold">{c.name}</p>
                  <p className="text-xs text-slate-500">{c.email}</p>
                </div>
              </div>
              {c.licenseNumber && <p className="mt-3 text-xs text-slate-500">License: {c.licenseNumber}</p>}
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-lg bg-ink-900 py-2"><b>{c._count.customers}</b><br /><span className="text-xs text-slate-500">Customers</span></div>
                <div className="rounded-lg bg-ink-900 py-2"><b>{c._count.extinguishers}</b><br /><span className="text-xs text-slate-500">Units</span></div>
                <div className="rounded-lg bg-ink-900 py-2"><b>{c._count.orders}</b><br /><span className="text-xs text-slate-500">Orders</span></div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
