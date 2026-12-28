import { useState } from 'react';
import { Blocks } from 'lucide-react';
import PageHeader from './PageHeader';
import AdminPlaceholder from './AdminPlaceholder';
import { usePageTitle } from '@/hooks/usePageTitle';
import { services } from '@/utils/services';

export default function AdminModulesPage() {
  usePageTitle('Module Management');
  const [enabled, setEnabled] = useState<Record<string, boolean>>(
    Object.fromEntries(services.map((s) => [s.id, s.status === 'available']))
  );

  return (
    <div>
      <PageHeader
        title="Module Management"
        description="Control which studios appear on the public website. Changes made in this interface are local to this design preview until cloud sync is added."
      />

      <div className="card-surface divide-y divide-slate-100">
        {services.map((s) => (
          <div key={s.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Blocks className="h-4 w-4 text-navy-600" />
                <h2 className="text-sm font-bold text-navy-900">{s.title}</h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    s.status === 'coming-soon'
                      ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                      : 'bg-green-50 text-green-700 ring-1 ring-green-200'
                  }`}
                >
                  {s.status === 'coming-soon' ? 'Engine in development' : 'Available'}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">{s.description}</p>
            </div>
            <label className="flex shrink-0 cursor-pointer items-center gap-2.5">
              <span className="text-xs font-medium text-slate-500">
                {enabled[s.id] ? 'Enabled' : 'Disabled'}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={enabled[s.id]}
                aria-label={`Toggle ${s.title}`}
                onClick={() => setEnabled((prev) => ({ ...prev, [s.id]: !prev[s.id] }))}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  enabled[s.id] ? 'bg-sky-accent' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    enabled[s.id] ? 'translate-x-[22px]' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </label>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <AdminPlaceholder
          title="Persistence pending"
          message="Module state is currently held in local interface state only. Saving modules to the cloud (Firestore) is planned for a later phase."
        />
      </div>
    </div>
  );
}
