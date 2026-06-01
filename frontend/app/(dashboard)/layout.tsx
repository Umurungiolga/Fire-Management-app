'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Flame, LayoutDashboard, FireExtinguisher, Users, Building2,
  ShoppingCart, Bell, LogOut,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { Spinner } from '@/components/ui';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'COMPANY', 'CUSTOMER'] },
  { href: '/extinguishers', label: 'Extinguishers', icon: FireExtinguisher, roles: ['ADMIN', 'COMPANY', 'CUSTOMER'] },
  { href: '/customers', label: 'Customers', icon: Users, roles: ['ADMIN', 'COMPANY'] },
  { href: '/orders', label: 'Orders', icon: ShoppingCart, roles: ['ADMIN', 'COMPANY'] },
  { href: '/companies', label: 'Companies', icon: Building2, roles: ['ADMIN'] },
  { href: '/notifications', label: 'Notifications', icon: Bell, roles: ['ADMIN', 'COMPANY', 'CUSTOMER'] },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  if (loading || !user) return <div className="grid min-h-screen place-items-center"><Spinner /></div>;

  const nav = NAV.filter((n) => n.roles.includes(user.role));

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-ink-600 bg-ink-800/60 p-5 md:flex">
        <Link href="/dashboard" className="mb-8 flex items-center gap-2 text-lg font-extrabold">
          <Flame className="text-flame-500" /> Fireguard
        </Link>
        <nav className="flex-1 space-y-1">
          {nav.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  active
                    ? 'bg-flame-500/15 text-flame-300 shadow-glow'
                    : 'text-slate-400 hover:bg-ink-700 hover:text-slate-200',
                )}
              >
                <item.icon size={18} /> {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-4 rounded-xl border border-ink-600 bg-ink-900 p-3">
          <p className="truncate text-sm font-semibold text-slate-200">{user.name}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
          <span className="mt-2 inline-block rounded-full bg-ink-700 px-2 py-0.5 text-[10px] uppercase tracking-wide text-flame-400">
            {user.role}
          </span>
          <button onClick={logout} className="mt-3 flex w-full items-center gap-2 text-sm text-slate-400 hover:text-red-300">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 px-6 py-8 md:px-10">{children}</main>
    </div>
  );
}
