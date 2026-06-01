'use client';

import { useEffect, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Card, Spinner, StatusBadge, EmptyState } from '@/components/ui';
import { formatDate } from '@/lib/utils';

interface Extinguisher {
  id: string;
  serialNumber: string;
  type: string;
  capacityKg: string;
  location?: string;
  expiryDate: string;
  status: any;
  daysUntilExpiry: number;
  customer?: { name: string };
}

const TYPES = ['WATER', 'FOAM', 'CO2', 'DRY_POWDER', 'WET_CHEMICAL', 'CLEAN_AGENT'];

export default function ExtinguishersPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'ADMIN' || user?.role === 'COMPANY';
  const [items, setItems] = useState<Extinguisher[] | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [open, setOpen] = useState(false);

  async function load() {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (statusFilter) params.set('status', statusFilter);
    const r = await api<{ data: Extinguisher[] }>(`/extinguishers?${params}`);
    setItems(r.data);
  }

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter]);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Extinguishers</h1>
          <p className="text-sm text-slate-400">Your tracked fire-protection fleet.</p>
        </div>
        {canManage && (
          <button onClick={() => setOpen(true)} className="btn-primary">
            <Plus size={16} /> Register extinguisher
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={16} className="absolute left-3.5 top-3 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search serial or location…"
            className="input pl-10"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input max-w-[200px]">
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="EXPIRING_SOON">Expiring soon</option>
          <option value="EXPIRED">Expired</option>
          <option value="REPLACED">Replaced</option>
        </select>
      </div>

      {!items ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState title="No extinguishers found" hint={canManage ? 'Register one to get started.' : undefined} />
      ) : (
        <Card className="overflow-hidden p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-ink-600 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Serial</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Location</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Expiry</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((e) => (
                <tr key={e.id} className="border-b border-ink-700 last:border-0 hover:bg-ink-700/40">
                  <td className="px-5 py-3 font-semibold">{e.serialNumber}</td>
                  <td className="px-5 py-3 text-slate-300">{e.type.replace('_', ' ')}</td>
                  <td className="px-5 py-3 text-slate-400">{e.location ?? '—'}</td>
                  <td className="px-5 py-3 text-slate-400">{e.customer?.name ?? '—'}</td>
                  <td className="px-5 py-3">
                    <span className="text-slate-300">{formatDate(e.expiryDate)}</span>
                    <span className={`ml-2 text-xs ${e.daysUntilExpiry <= 0 ? 'text-red-400' : e.daysUntilExpiry <= 30 ? 'text-amber-400' : 'text-slate-500'}`}>
                      {e.daysUntilExpiry <= 0 ? `${-e.daysUntilExpiry}d overdue` : `${e.daysUntilExpiry}d left`}
                    </span>
                  </td>
                  <td className="px-5 py-3"><StatusBadge status={e.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {open && <RegisterDrawer onClose={() => setOpen(false)} onCreated={() => { setOpen(false); load(); }} />}
    </div>
  );
}

function RegisterDrawer({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [customers, setCustomers] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState({
    serialNumber: '', type: 'CO2', capacityKg: '5', location: '',
    manufactureDate: '', expiryDate: '', customerId: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ data: { id: string; name: string }[] }>('/customers').then((r) => {
      setCustomers(r.data);
      if (r.data[0]) setForm((f) => ({ ...f, customerId: r.data[0].id }));
    });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api('/extinguishers', { method: 'POST', body: form });
      onCreated();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="h-full w-full max-w-md overflow-y-auto border-l border-ink-600 bg-ink-800 p-6 animate-fade-up" onClick={(e) => e.stopPropagation()}>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-bold">Register extinguisher</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X /></button>
        </div>

        {error && <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">{error}</div>}

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Customer</label>
            <select required value={form.customerId} onChange={set('customerId')} className="input">
              {customers.length === 0 && <option value="">No customers — add one first</option>}
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Serial number</label>
            <input required value={form.serialNumber} onChange={set('serialNumber')} className="input" placeholder="EXT-A104" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Type</label>
              <select value={form.type} onChange={set('type')} className="input">
                {TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Capacity (kg)</label>
              <input type="number" step="0.5" min="0" required value={form.capacityKg} onChange={set('capacityKg')} className="input" />
            </div>
          </div>
          <div>
            <label className="label">Location</label>
            <input value={form.location} onChange={set('location')} className="input" placeholder="Floor 2 — kitchen" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Manufactured</label>
              <input type="date" required value={form.manufactureDate} onChange={set('manufactureDate')} className="input" />
            </div>
            <div>
              <label className="label">Expires</label>
              <input type="date" required value={form.expiryDate} onChange={set('expiryDate')} className="input" />
            </div>
          </div>
          <button disabled={saving || !form.customerId} className="btn-primary w-full">
            {saving ? 'Saving…' : 'Register extinguisher'}
          </button>
        </form>
      </div>
    </div>
  );
}
