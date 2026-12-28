import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, Printer, ShieldCheck } from 'lucide-react';
import type { NavItem } from '@/types';

const navItems: NavItem[] = [
  { label: 'Home', path: '/' },
  { label: 'All Services', path: '/services' },
  { label: 'About', path: '/about' },
  { label: 'Contact', path: '/contact' },
];

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Smart Print Studio home">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-lg ${
          inverted ? 'bg-white/10 text-sky-accent' : 'bg-navy-800 text-sky-accent'
        }`}
      >
        <Printer className="h-5 w-5" strokeWidth={2.2} />
      </span>
      <span className="leading-tight">
        <span
          className={`block text-sm font-bold tracking-tight ${inverted ? 'text-white' : 'text-navy-900'}`}
        >
          Smart Print Studio
        </span>
        <span className={`block text-[11px] font-medium ${inverted ? 'text-navy-200' : 'text-slate-500'}`}>
          Photo &amp; Document Printing
        </span>
      </span>
    </Link>
  );
}

export default function Header() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, []);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
      isActive ? 'text-navy-800' : 'text-navy-700 hover:text-navy-900 hover:bg-navy-50'
    }`;

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `block rounded-lg px-4 py-3 text-base font-semibold transition-colors ${
      isActive ? 'bg-navy-50 text-navy-900' : 'text-navy-700 hover:bg-navy-50'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink key={item.path} to={item.path} end={item.path === '/'} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
          <Link
            to="/admin/login"
            className="ml-2 inline-flex items-center gap-1.5 rounded-lg border border-navy-200 px-3.5 py-2 text-sm font-semibold text-navy-700 transition-colors hover:border-navy-300 hover:bg-navy-50"
          >
            <ShieldCheck className="h-4 w-4" />
            Admin Login
          </Link>
          <Link to="/services" className="btn-primary ml-2 !px-4 !py-2">
            Explore Studios
          </Link>
        </nav>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-navy-800 hover:bg-navy-50 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <nav className="border-t border-slate-200 bg-white px-4 pb-4 pt-2 md:hidden" aria-label="Mobile navigation">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={mobileLinkClass}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink to="/admin/login" className={mobileLinkClass} onClick={() => setOpen(false)}>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" />
                Admin Login
              </span>
            </NavLink>
            <Link to="/services" className="btn-primary mt-2" onClick={() => setOpen(false)}>
              Explore Studios
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
