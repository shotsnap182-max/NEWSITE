import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Blocks,
  CreditCard,
  UserSquare,
  FileText,
  Settings,
  ShieldAlert,
  Menu,
  X,
  Printer,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import type { NavItem } from '@/types';

const adminNav: NavItem[] = [
  { label: 'Dashboard', path: '/admin/dashboard' },
  { label: 'Modules', path: '/admin/modules' },
  { label: 'Card Presets', path: '/admin/card-presets' },
  { label: 'Photo Presets', path: '/admin/photo-presets' },
  { label: 'Paper Presets', path: '/admin/paper-presets' },
  { label: 'Settings', path: '/admin/settings' },
];

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  '/admin/dashboard': LayoutDashboard,
  '/admin/modules': Blocks,
  '/admin/card-presets': CreditCard,
  '/admin/photo-presets': UserSquare,
  '/admin/paper-presets': FileText,
  '/admin/settings': Settings,
};

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Admin navigation">
      {adminNav.map((item) => {
        const Icon = iconMap[item.path] ?? FileText;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-navy-800 text-white'
                  : 'text-navy-100 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" />
            {item.label}
          </NavLink>
        );
      })}
    </nav>
  );
}

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-navy-950 lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-sky-accent">
            <Printer className="h-[18px] w-[18px]" />
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-bold text-white">Smart Print Studio</span>
            <span className="block text-[11px] font-medium text-navy-300">Admin Panel</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <SidebarNav />
        </div>
        <div className="border-t border-white/10 p-4">
          <div className="flex items-start gap-2 rounded-lg bg-amber-400/10 p-3 text-xs text-amber-200">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>Authentication pending — Firebase integration in a later phase.</span>
          </div>
          <Link
            to="/"
            className="mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-navy-200 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Website
          </Link>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-white/10 bg-navy-950 px-4 lg:hidden">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-sky-accent">
            <Printer className="h-4 w-4" />
          </span>
          <span className="text-sm font-bold text-white">Admin Panel</span>
        </div>
        <button
          type="button"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/10"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? 'Close admin menu' : 'Open admin menu'}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-30 lg:hidden">
          <div
            className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <button
            type="button"
            className="sr-only"
            onClick={() => setOpen(false)}
            tabIndex={-1}
            aria-label="Close admin menu"
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-navy-950 pt-14 shadow-2xl">
            <div className="flex-1 overflow-y-auto px-3 py-4">
              <SidebarNav onNavigate={() => setOpen(false)} />
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-400/10 p-3 text-xs text-amber-200">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>Authentication pending — Firebase integration in a later phase.</span>
              </div>
            </div>
            <div className="border-t border-white/10 p-4">
              <Link
                to="/"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-navy-200 hover:bg-white/10 hover:text-white"
                onClick={() => setOpen(false)}
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Website
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Content */}
      <div className="flex min-h-screen w-full flex-col lg:pl-64">
        <a
          href="#admin-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy-900"
        >
          Skip to admin content
        </a>
        <div key={pathname} className="flex-1 pt-14 lg:pt-0">
          <div id="admin-content" className="mx-auto max-w-6xl animate-fade-up px-4 py-8 sm:px-6 lg:px-10" tabIndex={-1}>
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
