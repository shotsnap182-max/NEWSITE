import { Link } from 'react-router-dom';
import {
  Activity,
  Blocks,
  CreditCard,
  UserSquare,
  FileText,
  Settings,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import PageHeader from './PageHeader';
import { usePageTitle } from '@/hooks/usePageTitle';

const stats = [
  { label: 'Modules configured', value: '6', icon: Blocks, to: '/admin/modules' },
  { label: 'Card presets', value: '3', icon: CreditCard, to: '/admin/card-presets' },
  { label: 'Photo presets', value: '4', icon: UserSquare, to: '/admin/photo-presets' },
  { label: 'Paper presets', value: '4', icon: FileText, to: '/admin/paper-presets' },
];

const quickLinks = [
  { label: 'Manage modules', description: 'Enable or disable the six public studios.', icon: Blocks, to: '/admin/modules' },
  { label: 'Card presets', description: 'PVC card sizes and layout defaults.', icon: CreditCard, to: '/admin/card-presets' },
  { label: 'Photo presets', description: 'Passport and standard photo dimensions.', icon: UserSquare, to: '/admin/photo-presets' },
  { label: 'Paper presets', description: 'Sheet sizes and margin defaults.', icon: FileText, to: '/admin/paper-presets' },
  { label: 'Website settings', description: 'Site name, tagline and contact details.', icon: Settings, to: '/admin/settings' },
];

export default function AdminDashboardPage() {
  usePageTitle('Admin Dashboard');
  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="A high-level view of the platform. Configuration made here will drive the public tools once they go live."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            to={s.to}
            className="card-surface group p-5 transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-50 text-navy-700 group-hover:bg-sky-accent/10 group-hover:text-sky-700">
                <s.icon className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <ArrowRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-sky-700" />
            </div>
            <p className="mt-4 text-3xl font-extrabold text-navy-900">{s.value}</p>
            <p className="mt-1 text-xs font-medium text-slate-500">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="card-surface p-6 lg:col-span-2">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-accent/10 text-sky-700">
              <TrendingUp className="h-[18px] w-[18px]" />
            </span>
            <h2 className="text-base font-bold text-navy-900">Quick actions</h2>
          </div>
          <ul className="mt-5 divide-y divide-slate-100">
            {quickLinks.map((q) => (
              <li key={q.to}>
                <Link to={q.to} className="group flex items-center gap-4 py-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700 transition-colors group-hover:bg-sky-accent/10 group-hover:text-sky-700">
                    <q.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-navy-900 group-hover:text-sky-700">
                      {q.label}
                    </span>
                    <span className="block truncate text-xs text-slate-500">{q.description}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-700" />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="card-surface p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-accent/10 text-sky-700">
              <Activity className="h-[18px] w-[18px]" />
            </span>
            <h2 className="text-base font-bold text-navy-900">System status</h2>
          </div>
          <ul className="mt-5 space-y-4 text-sm">
            <li className="flex items-center justify-between gap-3">
              <span className="text-slate-600">Public website</span>
              <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700 ring-1 ring-green-200">
                Live
              </span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="text-slate-600">Editing engines</span>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
                In development
              </span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="text-slate-600">Admin authentication</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                Pending Firebase
              </span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="text-slate-600">Cloud sync (Firestore)</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                Planned — Phase 6
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
