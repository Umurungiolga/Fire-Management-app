'use client';

import { useEffect, useState } from 'react';
import { Bell, CheckCheck, AlertTriangle, XCircle, Info } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, Spinner, EmptyState } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';

interface Notification {
  id: string;
  type: 'EXPIRY_WARNING' | 'EXPIRED' | 'ORDER_UPDATE' | 'GENERAL';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

const ICON = {
  EXPIRED: { icon: XCircle, color: 'text-red-400' },
  EXPIRY_WARNING: { icon: AlertTriangle, color: 'text-amber-400' },
  ORDER_UPDATE: { icon: Info, color: 'text-sky-400' },
  GENERAL: { icon: Bell, color: 'text-flame-400' },
};

export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[] | null>(null);

  async function load() {
    const r = await api<{ data: Notification[] }>('/notifications');
    setItems(r.data);
  }
  useEffect(() => { load(); }, []);

  async function markAllRead() {
    await api('/notifications/read-all', { method: 'PATCH' });
    load();
  }
  async function markRead(id: string) {
    await api(`/notifications/${id}/read`, { method: 'PATCH' });
    setItems((prev) => prev?.map((n) => (n.id === id ? { ...n, read: true } : n)) ?? null);
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-sm text-slate-400">Expiry alerts and updates.</p>
        </div>
        <button onClick={markAllRead} className="btn-ghost"><CheckCheck size={16} /> Mark all read</button>
      </div>

      {!items ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState title="No notifications yet" hint="You're all caught up." />
      ) : (
        <div className="space-y-3">
          {items.map((n) => {
            const cfg = ICON[n.type] ?? ICON.GENERAL;
            return (
              <Card
                key={n.id}
                className={cn('flex items-start gap-4 transition', !n.read && 'border-flame-500/30')}
              >
                <cfg.icon className={cn('mt-0.5 shrink-0', cfg.color)} />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">{n.title}</p>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-flame-500" />}
                  </div>
                  <p className="mt-1 text-sm text-slate-400">{n.message}</p>
                  <p className="mt-2 text-xs text-slate-600">{formatDate(n.createdAt)}</p>
                </div>
                {!n.read && (
                  <button onClick={() => markRead(n.id)} className="text-xs text-flame-400 hover:underline">
                    Mark read
                  </button>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
