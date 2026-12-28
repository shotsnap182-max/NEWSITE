import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Printer, Lock, User, ShieldAlert, ArrowLeft, ArrowRight } from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function AdminLoginPage() {
  usePageTitle('Admin Sign In');
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const restricted = (location.state as { adminRestricted?: boolean } | null)?.adminRestricted === true;

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-950 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-sky-accent">
            <Printer className="h-7 w-7" />
          </span>
          <h1 className="mt-5 text-2xl font-extrabold text-white">Smart Print Studio</h1>
          <p className="mt-1 text-sm text-navy-300">Administrator Sign In</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-7 shadow-2xl backdrop-blur">
          {restricted && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg bg-red-500/10 p-3.5 text-xs leading-relaxed text-red-200 ring-1 ring-red-400/30"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                The Admin Panel is restricted. Admin authentication is not configured yet, so the
                page you requested could not be opened.
              </span>
            </div>
          )}
          <div
            className={`flex items-start gap-2.5 rounded-lg bg-amber-400/10 p-3.5 text-xs leading-relaxed text-amber-200 ${
              restricted ? 'mt-3' : ''
            }`}
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Admin authentication is not configured yet. This screen shows the design of the
              future admin sign-in — secure authentication will be integrated with Firebase in a
              later phase. No credentials exist and nothing is submitted.
            </span>
          </div>

          <form className="mt-6 space-y-5" onSubmit={(e) => e.preventDefault()}>
            <div>
              <label htmlFor="admin-email" className="mb-1.5 block text-sm font-medium text-navy-100">
                Email address
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled
                  placeholder="admin@example.com"
                  className="w-full rounded-lg border border-white/15 bg-white/5 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-navy-400 opacity-60 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium text-navy-100">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled
                  placeholder="Available after Firebase integration"
                  className="w-full rounded-lg border border-white/15 bg-white/5 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-navy-400 opacity-60 focus:outline-none"
                />
              </div>
            </div>
            <button type="submit" disabled className="btn-accent w-full opacity-60">
              Sign In (coming soon)
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <Link
          to="/"
          className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-navy-300 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to website
        </Link>
      </div>
    </div>
  );
}
