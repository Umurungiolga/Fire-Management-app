import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Status = 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'REPLACED' | 'DECOMMISSIONED';

const STATUS_STYLES: Record<Status, string> = {
  ACTIVE: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  EXPIRING_SOON: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  EXPIRED: 'bg-red-500/15 text-red-300 border-red-500/30',
  REPLACED: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  DECOMMISSIONED: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        STATUS_STYLES[status] ?? STATUS_STYLES.ACTIVE,
      )}
    >
      {status.replace('_', ' ').toLowerCase()}
    </span>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('card p-5', className)}>{children}</div>;
}

export function Spinner() {
  return (
    <div className="flex h-40 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-ink-600 border-t-flame-500" />
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-1 p-12 text-center">
      <p className="font-semibold text-slate-200">{title}</p>
      {hint && <p className="text-sm text-slate-500">{hint}</p>}
    </div>
  );
}
