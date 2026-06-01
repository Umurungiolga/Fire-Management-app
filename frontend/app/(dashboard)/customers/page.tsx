'use client';

import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, Spinner, EmptyState } from '@/components/ui';

interface Customer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  company?: { name: string };
  _count: { extinguishers: number; orders: number };
}

export default function CustomersPage() {
  const [items, setItems] = useState<Customer[] | null>(null);
  const [open, setOpen] = useState(false);

  async function load() {
    const r = await api<{ data: Customer[] }>('/customers');
    setItems(r.data);
  }
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="text-sm text-slate-400">Organizations and people you protect.</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} /> Add customer</button>
      </div>

      {!items ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState title="No customers yet" hint="Add your first customer." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <Card key={c.id}>
              <p className="text-lg font-bold">{c.name}</p>
              <p className="text-sm text-slate-400">{c.email}</p>
              {c.phone && <p className="text-sm text-slate-500">{c.phone}</p>}
              <div className="mt-4 flex gap-4 text-sm">
                <span className="text-slate-300"><b>{c._count.extinguishers}</b> units</span>
                <span className="text-slate-300"><b>{c._count.orders}</b> orders</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {open && <AddCustomer onClose={() => setOpen(false)} onCreated={() => { setOpen(false); load(); }} />}
    </div>
  );
}

function AddCustomer({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', createAccount: true });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api('/customers', { method: 'POST', body: form });
      onCreated();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }
  const set = (k: string) => (e: any) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="h-full w-full max-w-md border-l border-ink-600 bg-ink-800 p-6 animate-fade-up" onClick={(e) => e.stopPropagation()}>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-bold">Add customer</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X /></button>
        </div>
        {error && <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">{error}</div>}
        <form onSubmit={submit} className="space-y-4">
          <div><label className="label">Name</label><input required value={form.name} onChange={set('name')} className="input" /></div>
          <div><label className="label">Email</label><input type="email" required value={form.email} onChange={set('email')} className="input" /></div>
          <div><label className="label">Phone</label><input value={form.phone} onChange={set('phone')} className="input" /></div>
          <div><label className="label">Address</label><input value={form.address} onChange={set('address')} className="input" /></div>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={form.createAccount} onChange={(e) => setForm((f) => ({ ...f, createAccount: e.target.checked }))} />
            Create a login account (lets them sign in to view their extinguishers)
          </label>
          <button disabled={saving} className="btn-primary w-full">{saving ? 'Saving…' : 'Add customer'}</button>
        </form>
      </div>
    </div>
  );
}
