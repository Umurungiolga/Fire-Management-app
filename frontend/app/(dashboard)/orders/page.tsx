'use client';

import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, Spinner, EmptyState } from '@/components/ui';
import { formatDate } from '@/lib/utils';

interface Order {
  id: string;
  orderNumber: string;
  quantity: number;
  totalAmount: string;
  status: string;
  createdAt: string;
  customer: { name: string };
  _count: { extinguishers: number };
}

const STATUS_COLOR: Record<string, string> = {
  PENDING: 'text-amber-300',
  CONFIRMED: 'text-sky-300',
  DELIVERED: 'text-emerald-300',
  CANCELLED: 'text-red-300',
};

export default function OrdersPage() {
  const [items, setItems] = useState<Order[] | null>(null);
  const [open, setOpen] = useState(false);

  async function load() {
    const r = await api<{ data: Order[] }>('/orders');
    setItems(r.data);
  }
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Orders</h1>
          <p className="text-sm text-slate-400">Purchases of fire-protection equipment.</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} /> New order</button>
      </div>

      {!items ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState title="No orders yet" hint="Create your first order." />
      ) : (
        <Card className="overflow-hidden p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-ink-600 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Order #</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Qty</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {items.map((o) => (
                <tr key={o.id} className="border-b border-ink-700 last:border-0 hover:bg-ink-700/40">
                  <td className="px-5 py-3 font-semibold">{o.orderNumber}</td>
                  <td className="px-5 py-3 text-slate-300">{o.customer.name}</td>
                  <td className="px-5 py-3 text-slate-400">{o.quantity}</td>
                  <td className="px-5 py-3 text-slate-400">${Number(o.totalAmount).toLocaleString()}</td>
                  <td className={`px-5 py-3 font-semibold ${STATUS_COLOR[o.status] ?? ''}`}>{o.status}</td>
                  <td className="px-5 py-3 text-slate-500">{formatDate(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {open && <NewOrder onClose={() => setOpen(false)} onCreated={() => { setOpen(false); load(); }} />}
    </div>
  );
}

function NewOrder({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [customers, setCustomers] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState({ customerId: '', quantity: '1', totalAmount: '0', notes: '' });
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
      await api('/orders', { method: 'POST', body: form });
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
          <h2 className="text-lg font-bold">New order</h2>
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
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Quantity</label><input type="number" min="1" required value={form.quantity} onChange={set('quantity')} className="input" /></div>
            <div><label className="label">Total ($)</label><input type="number" min="0" step="0.01" value={form.totalAmount} onChange={set('totalAmount')} className="input" /></div>
          </div>
          <div><label className="label">Notes</label><input value={form.notes} onChange={set('notes')} className="input" /></div>
          <button disabled={saving || !form.customerId} className="btn-primary w-full">{saving ? 'Saving…' : 'Create order'}</button>
        </form>
      </div>
    </div>
  );
}
